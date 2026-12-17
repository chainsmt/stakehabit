#![no_std]

mod error;
mod events;
mod storage;
#[cfg(test)]
mod test;
mod types;

use soroban_sdk::{contract, contractimpl, token::TokenClient, Address, BytesN, Env, Vec};

pub use error::Error;
pub use types::*;

const MAX_DURATION_DAYS: u32 = 30;
const MAX_UTC_OFFSET_SECONDS: i32 = 14 * 60 * 60;

#[contract]
pub struct StakeHabit;

#[contractimpl]
impl StakeHabit {
    pub fn __constructor(
        env: Env,
        admin: Address,
        verifier: Address,
        timing: Timing,
        tokens: Vec<TokenEntry>,
    ) -> Result<(), Error> {
        if timing.day_seconds == 0 || timing.invite_seconds == 0 || timing.grace_seconds == 0 {
            return Err(Error::InvalidTiming);
        }
        storage::set_admin(&env, &admin);
        storage::set_verifier(&env, &verifier);
        storage::set_timing(&env, &timing);
        for entry in tokens.iter() {
            check_limits(&entry.limits)?;
            storage::set_token_limits(&env, &entry.token, &Some(entry.limits));
        }
        storage::extend_instance(&env);
        Ok(())
    }

    /// Creates a challenge and deposits the creator's stake. Returns the
    /// invitation hash, which identifies the challenge.
    pub fn create_challenge(
        env: Env,
        creator: Address,
        params: ChallengeParams,
    ) -> Result<BytesN<32>, Error> {
        creator.require_auth();
        require_not_paused(&env)?;
        check_params(&env, &params)?;
        storage::extend_instance(&env);

        let join_deadline = env
            .ledger()
            .timestamp()
            .checked_add(storage::timing(&env).invite_seconds)
            .ok_or(Error::Overflow)?;
        let id = params.invite_hash.clone();
        if storage::has_challenge(&env, &id) {
            return Err(Error::ChallengeExists);
        }
        let token = params.token.clone();
        let stake_amount = params.stake_amount;
        storage::set_challenge(
            &env,
            &Challenge {
                creator: creator.clone(),
                opponent: None,
                params,
                join_deadline,
                start_timestamp: 0,
                end_timestamp: 0,
                creator_score: 0,
                opponent_score: 0,
                results_submitted: 0,
                status: Status::Open,
            },
        );
        deposit(&env, &token, &creator, stake_amount);

        events::ChallengeCreated {
            id: id.clone(),
            creator,
            token,
            stake_amount,
            join_deadline,
        }
        .publish(&env);
        Ok(id)
    }

    /// Deposits the opponent's stake and activates the challenge.
    pub fn join_challenge(
        env: Env,
        id: BytesN<32>,
        opponent: Address,
        invite_secret: BytesN<32>,
    ) -> Result<(), Error> {
        opponent.require_auth();
        require_not_paused(&env)?;
        storage::extend_instance(&env);

        let mut challenge = storage::challenge(&env, &id)?;
        require_status(&challenge, Status::Open)?;
        let now = env.ledger().timestamp();
        if now >= challenge.join_deadline {
            return Err(Error::InviteExpired);
        }
        if opponent == challenge.creator {
            return Err(Error::SameParticipant);
        }
        let hash = env.crypto().sha256(&invite_secret.into()).to_bytes();
        if hash != challenge.params.invite_hash {
            return Err(Error::InvalidInvite);
        }

        let day_seconds = storage::timing(&env).day_seconds;
        let start = next_day_start(now, day_seconds, challenge.params.utc_offset_seconds)?;
        let end = day_end(start, day_seconds, challenge.params.duration_days - 1)?;
        challenge.opponent = Some(opponent.clone());
        challenge.start_timestamp = start;
        challenge.end_timestamp = end;
        challenge.status = Status::Active;
        storage::set_challenge(&env, &challenge);
        deposit(
            &env,
            &challenge.params.token,
            &opponent,
            challenge.params.stake_amount,
        );

        events::ChallengeJoined {
            id,
            opponent,
            start_timestamp: start,
            end_timestamp: end,
        }
        .publish(&env);
        Ok(())
    }

    /// Refunds an open challenge. Only the creator can cancel before the
    /// invitation expires; anyone can trigger the refund afterwards.
    pub fn cancel_challenge(env: Env, id: BytesN<32>) -> Result<(), Error> {
        let mut challenge = storage::challenge(&env, &id)?;
        require_status(&challenge, Status::Open)?;
        if env.ledger().timestamp() < challenge.join_deadline {
            challenge.creator.require_auth();
        }
        storage::extend_instance(&env);

        challenge.status = Status::Cancelled;
        storage::set_challenge(&env, &challenge);
        pay(
            &env,
            &challenge.params.token,
            &challenge.creator,
            challenge.params.stake_amount,
        )?;
        events::ChallengeCancelled { id }.publish(&env);
        Ok(())
    }

    /// Records one participant's result for one closed day (zero-based).
    pub fn submit_daily_result(
        env: Env,
        id: BytesN<32>,
        participant: Address,
        day: u32,
        success: bool,
        proof_hash: BytesN<32>,
    ) -> Result<(), Error> {
        storage::verifier(&env).require_auth();
        storage::extend_instance(&env);

        let mut challenge = storage::challenge(&env, &id)?;
        require_status(&challenge, Status::Active)?;
        let is_creator = participant == challenge.creator;
        if !is_creator && Some(participant.clone()) != challenge.opponent {
            return Err(Error::NotParticipant);
        }
        if day >= challenge.params.duration_days {
            return Err(Error::InvalidDay);
        }
        let timing = storage::timing(&env);
        let now = env.ledger().timestamp();
        if now < day_end(challenge.start_timestamp, timing.day_seconds, day)? {
            return Err(Error::DayNotClosed);
        }
        if now >= grace_end(&challenge, &timing)? {
            return Err(Error::SubmissionClosed);
        }
        if storage::result(&env, &id, &participant, day).is_some() {
            return Err(Error::ResultExists);
        }

        let result = DailyResult {
            success,
            proof_hash: proof_hash.clone(),
        };
        storage::set_result(&env, &id, &participant, day, &result);
        challenge.results_submitted += 1;
        if success {
            if is_creator {
                challenge.creator_score += 1;
            } else {
                challenge.opponent_score += 1;
            }
        }
        storage::set_challenge(&env, &challenge);

        events::ResultSubmitted {
            id,
            participant,
            day,
            success,
            proof_hash,
        }
        .publish(&env);
        Ok(())
    }

    /// Settles a completed challenge. Anyone can call it.
    pub fn finalize_challenge(env: Env, id: BytesN<32>) -> Result<(), Error> {
        let mut challenge = storage::challenge(&env, &id)?;
        require_status(&challenge, Status::Active)?;
        let now = env.ledger().timestamp();
        let all_submitted = challenge.results_submitted == 2 * challenge.params.duration_days;
        let ended = now >= challenge.end_timestamp;
        let grace_over = now >= grace_end(&challenge, &storage::timing(&env))?;
        if !(ended && all_submitted || grace_over) {
            return Err(Error::NotFinalizable);
        }
        storage::extend_instance(&env);

        challenge.status = Status::Settled;
        storage::set_challenge(&env, &challenge);

        let creator = challenge.creator;
        // An active challenge always has an opponent.
        let opponent = challenge.opponent.ok_or(Error::InvalidStatus)?;
        let token = challenge.params.token;
        let stake = challenge.params.stake_amount;
        let total_pool = stake.checked_mul(2).ok_or(Error::Overflow)?;
        let winner = match challenge.creator_score.cmp(&challenge.opponent_score) {
            core::cmp::Ordering::Greater => Some(creator.clone()),
            core::cmp::Ordering::Less => Some(opponent.clone()),
            core::cmp::Ordering::Equal => None,
        };
        match &winner {
            Some(winner) => pay(&env, &token, winner, total_pool)?,
            None => {
                pay(&env, &token, &creator, stake)?;
                pay(&env, &token, &opponent, stake)?;
            }
        }

        events::ChallengeSettled {
            id,
            winner,
            creator_score: challenge.creator_score,
            opponent_score: challenge.opponent_score,
            total_pool,
        }
        .publish(&env);
        Ok(())
    }

    /// Retries failed payouts. Funds only ever go to `recipient`.
    pub fn claim(env: Env, recipient: Address, token: Address) -> Result<i128, Error> {
        let amount = storage::claimable(&env, &recipient, &token);
        if amount == 0 {
            return Err(Error::NothingToClaim);
        }
        storage::extend_instance(&env);
        storage::set_claimable(&env, &recipient, &token, 0);
        TokenClient::new(&env, &token).transfer(
            &env.current_contract_address(),
            &recipient,
            &amount,
        );
        events::Claimed {
            recipient,
            token,
            amount,
        }
        .publish(&env);
        Ok(amount)
    }

    pub fn set_verifier(env: Env, verifier: Address) {
        require_admin(&env);
        storage::set_verifier(&env, &verifier);
        events::VerifierSet { verifier }.publish(&env);
    }

    /// Adds or updates a token, or removes it when `limits` is empty.
    /// Existing challenges are not affected.
    pub fn set_token(env: Env, token: Address, limits: Option<TokenLimits>) -> Result<(), Error> {
        require_admin(&env);
        if let Some(limits) = &limits {
            check_limits(limits)?;
        }
        storage::set_token_limits(&env, &token, &limits);
        events::TokenSet { token, limits }.publish(&env);
        Ok(())
    }

    /// Blocks new challenges and joins. Everything else keeps working.
    pub fn pause(env: Env) {
        require_admin(&env);
        storage::set_paused(&env, true);
        events::PausedSet { paused: true }.publish(&env);
    }

    pub fn unpause(env: Env) {
        require_admin(&env);
        storage::set_paused(&env, false);
        events::PausedSet { paused: false }.publish(&env);
    }

    pub fn get_challenge(env: Env, id: BytesN<32>) -> Result<Challenge, Error> {
        storage::challenge(&env, &id)
    }

    pub fn get_result(
        env: Env,
        id: BytesN<32>,
        participant: Address,
        day: u32,
    ) -> Option<DailyResult> {
        storage::result(&env, &id, &participant, day)
    }

    pub fn get_claimable(env: Env, recipient: Address, token: Address) -> i128 {
        storage::claimable(&env, &recipient, &token)
    }
}

fn require_admin(env: &Env) {
    storage::admin(env).require_auth();
    storage::extend_instance(env);
}

fn require_not_paused(env: &Env) -> Result<(), Error> {
    if storage::is_paused(env) {
        return Err(Error::Paused);
    }
    Ok(())
}

fn require_status(challenge: &Challenge, status: Status) -> Result<(), Error> {
    if challenge.status != status {
        return Err(Error::InvalidStatus);
    }
    Ok(())
}

fn check_limits(limits: &TokenLimits) -> Result<(), Error> {
    // The upper bound keeps the two-stake pool within i128.
    if limits.min_stake <= 0
        || limits.max_stake < limits.min_stake
        || limits.max_stake > i128::MAX / 2
        || limits.max_manual_stake < limits.min_stake
        || limits.max_manual_stake > limits.max_stake
    {
        return Err(Error::InvalidLimits);
    }
    Ok(())
}

fn check_params(env: &Env, params: &ChallengeParams) -> Result<(), Error> {
    let limits = storage::token_limits(env, &params.token).ok_or(Error::TokenNotAllowed)?;
    let max = match params.verification {
        Verification::Manual => limits.max_manual_stake,
        Verification::Automatic => limits.max_stake,
    };
    if params.stake_amount < limits.min_stake || params.stake_amount > max {
        return Err(Error::InvalidStake);
    }
    if params.duration_days == 0 || params.duration_days > MAX_DURATION_DAYS {
        return Err(Error::InvalidDuration);
    }
    if params.daily_target == 0 {
        return Err(Error::InvalidTarget);
    }
    if !(-MAX_UTC_OFFSET_SECONDS..=MAX_UTC_OFFSET_SECONDS).contains(&params.utc_offset_seconds) {
        return Err(Error::InvalidUtcOffset);
    }
    Ok(())
}

/// First local midnight strictly after `now`.
fn next_day_start(now: u64, day_seconds: u64, utc_offset_seconds: i32) -> Result<u64, Error> {
    let offset = i64::from(utc_offset_seconds);
    let local = now.checked_add_signed(offset).ok_or(Error::Overflow)?;
    (local / day_seconds + 1)
        .checked_mul(day_seconds)
        .and_then(|midnight| midnight.checked_add_signed(-offset))
        .ok_or(Error::Overflow)
}

/// End of the zero-based `day`.
fn day_end(start: u64, day_seconds: u64, day: u32) -> Result<u64, Error> {
    (u64::from(day) + 1)
        .checked_mul(day_seconds)
        .and_then(|elapsed| start.checked_add(elapsed))
        .ok_or(Error::Overflow)
}

fn grace_end(challenge: &Challenge, timing: &Timing) -> Result<u64, Error> {
    challenge
        .end_timestamp
        .checked_add(timing.grace_seconds)
        .ok_or(Error::Overflow)
}

fn deposit(env: &Env, token: &Address, from: &Address, amount: i128) {
    TokenClient::new(env, token).transfer(from, env.current_contract_address(), &amount);
}

/// Pays from escrow. A failed transfer is credited instead, so one blocked
/// recipient cannot prevent the other from being paid.
fn pay(env: &Env, token: &Address, to: &Address, amount: i128) -> Result<(), Error> {
    let transfer =
        TokenClient::new(env, token).try_transfer(&env.current_contract_address(), to, &amount);
    if !matches!(transfer, Ok(Ok(()))) {
        let credited = storage::claimable(env, to, token)
            .checked_add(amount)
            .ok_or(Error::Overflow)?;
        storage::set_claimable(env, to, token, credited);
        events::PayoutCredited {
            recipient: to.clone(),
            token: token.clone(),
            amount,
        }
        .publish(env);
    }
    Ok(())
}
