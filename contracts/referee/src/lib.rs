#![no_std]
//! Keeps the score of StakeHabit challenges from what the players sign.
//!
//! A StakeHabit contract accepts results from its verifier only. When this
//! contract is the verifier, a day counts if the player signed "met" while the
//! day was open, and nobody can add, change, or hold back a result. It has no
//! owner and no settings, and one deployment serves any number of StakeHabit
//! contracts.

#[cfg(test)]
mod test;

use soroban_sdk::{
    contract, contractclient, contracterror, contractevent, contractimpl, contracttype, Address,
    BytesN, Env,
};
use stakehabit_wasm::{Challenge, Status};

/// The types of the deployed contract, from the file that is deployed.
mod stakehabit_wasm {
    soroban_sdk::contractimport!(file = "../stakehabit.wasm");
}

const DAY_IN_LEDGERS: u32 = 17_280;
/// As in StakeHabit: outlives the longest challenge.
const TTL_EXTEND_TO: u32 = 90 * DAY_IN_LEDGERS;
const TTL_THRESHOLD: u32 = 60 * DAY_IN_LEDGERS;

/// Codes below 100 are the ones of StakeHabit, so its answers pass through.
#[contracterror]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    ChallengeNotFound = 9,
    InvalidStatus = 10,
    NotParticipant = 14,
    InvalidDay = 15,
    DayNotClosed = 16,
    SubmissionClosed = 17,
    ResultExists = 18,
    Overflow = 21,
    DayNotOpen = 101,
}

/// What a player signed for one day.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct CheckIn {
    /// Whether the player says that the daily target was met.
    pub met: bool,
    /// Salted hash of the number, which stays off Stellar.
    pub proof_hash: BytesN<32>,
}

#[contracttype]
#[derive(Clone)]
enum DataKey {
    /// StakeHabit contract, challenge, player, and zero-based day.
    CheckIn(Address, BytesN<32>, Address, u32),
}

#[contractevent]
pub struct CheckedIn {
    #[topic]
    pub id: BytesN<32>,
    #[topic]
    pub player: Address,
    pub stakehabit: Address,
    pub day: u32,
    pub met: bool,
    pub proof_hash: BytesN<32>,
}

#[contractclient(name = "StakeHabitClient")]
#[allow(dead_code)]
trait StakeHabit {
    fn get_challenge(env: Env, id: BytesN<32>) -> Result<Challenge, Error>;
    fn submit_daily_result(
        env: Env,
        id: BytesN<32>,
        participant: Address,
        day: u32,
        success: bool,
        proof_hash: BytesN<32>,
    ) -> Result<(), Error>;
}

#[contract]
pub struct Referee;

#[contractimpl]
impl Referee {
    /// Stores the player's own result for the zero-based `day`, which must be
    /// open now. The player can replace it until the day ends.
    pub fn check_in(
        env: Env,
        stakehabit: Address,
        id: BytesN<32>,
        player: Address,
        day: u32,
        met: bool,
        proof_hash: BytesN<32>,
    ) -> Result<(), Error> {
        player.require_auth();
        let challenge = active_challenge(&env, &stakehabit, &id)?;
        if player != challenge.creator && Some(player.clone()) != challenge.opponent {
            return Err(Error::NotParticipant);
        }
        if open_day(&challenge, env.ledger().timestamp())? != Some(day) {
            return Err(Error::DayNotOpen);
        }

        let key = DataKey::CheckIn(stakehabit.clone(), id.clone(), player.clone(), day);
        let check_in = CheckIn {
            met,
            proof_hash: proof_hash.clone(),
        };
        let storage = env.storage().persistent();
        storage.set(&key, &check_in);
        storage.extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND_TO);
        extend_instance(&env);

        CheckedIn {
            id,
            player,
            stakehabit,
            day,
            met,
            proof_hash,
        }
        .publish(&env);
        Ok(())
    }

    /// Records a finished day for both players. Anyone can call it, because
    /// the results are the ones the players signed. A day without a check-in
    /// is a missed day, with a hash of zeros.
    pub fn close_day(env: Env, stakehabit: Address, id: BytesN<32>, day: u32) -> Result<(), Error> {
        let challenge = active_challenge(&env, &stakehabit, &id)?;
        let opponent = challenge.opponent.ok_or(Error::InvalidStatus)?;
        let client = StakeHabitClient::new(&env, &stakehabit);
        for player in [challenge.creator, opponent] {
            let CheckIn { met, proof_hash } = Self::get_check_in(
                env.clone(),
                stakehabit.clone(),
                id.clone(),
                player.clone(),
                day,
            )
            .unwrap_or(CheckIn {
                met: false,
                proof_hash: BytesN::from_array(&env, &[0; 32]),
            });
            // StakeHabit checks that the day exists, is over, and is new.
            match client.try_submit_daily_result(&id, &player, &day, &met, &proof_hash) {
                Ok(Ok(())) => {}
                Err(Ok(error)) => return Err(error),
                // Undoes the whole call, so both results are recorded or none.
                _ => panic!(),
            }
        }
        extend_instance(&env);
        Ok(())
    }

    pub fn get_check_in(
        env: Env,
        stakehabit: Address,
        id: BytesN<32>,
        player: Address,
        day: u32,
    ) -> Option<CheckIn> {
        env.storage()
            .persistent()
            .get(&DataKey::CheckIn(stakehabit, id, player, day))
    }
}

fn active_challenge(env: &Env, stakehabit: &Address, id: &BytesN<32>) -> Result<Challenge, Error> {
    let challenge = match StakeHabitClient::new(env, stakehabit).try_get_challenge(id) {
        Ok(Ok(challenge)) => challenge,
        Err(Ok(error)) => return Err(error),
        _ => panic!(),
    };
    if challenge.status != Status::Active {
        return Err(Error::InvalidStatus);
    }
    Ok(challenge)
}

/// The zero-based day that is open at `now`, if any.
fn open_day(challenge: &Challenge, now: u64) -> Result<Option<u32>, Error> {
    let Challenge {
        start_timestamp: start,
        end_timestamp: end,
        ..
    } = *challenge;
    if now < start || now >= end {
        return Ok(None);
    }
    let day_seconds = (end - start) / u64::from(challenge.params.duration_days);
    let day = (now - start).checked_div(day_seconds);
    day.and_then(|day| u32::try_from(day).ok())
        .map(Some)
        .ok_or(Error::Overflow)
}

fn extend_instance(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(TTL_THRESHOLD, TTL_EXTEND_TO);
}
