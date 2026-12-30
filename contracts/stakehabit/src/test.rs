extern crate std;

use soroban_sdk::{
    testutils::{Address as _, IssuerFlags, Ledger, StellarAssetContract},
    token::{StellarAssetClient, TokenClient},
    vec, Address, BytesN, Env,
};

use crate::{
    ChallengeParams, Error, StakeHabit, StakeHabitClient, Status, Timing, TokenEntry, TokenLimits,
    Verification,
};

const DAY: u64 = 86_400;
const INVITE: u64 = 2 * DAY;
const GRACE: u64 = DAY;
/// 2026-12-28 10:00:00 UTC
const NOW: u64 = 1_798_452_000;
const STAKE: i128 = 100_000_000;
const FUNDS: i128 = 1_000_000_000;

struct Setup {
    env: Env,
    client: StakeHabitClient<'static>,
    asset: StellarAssetContract,
    token: TokenClient<'static>,
    admin: Address,
    creator: Address,
    opponent: Address,
    secret: BytesN<32>,
}

impl Setup {
    fn new() -> Self {
        let env = Env::default();
        env.mock_all_auths();
        env.ledger().set_timestamp(NOW);
        let asset = env.register_stellar_asset_contract_v2(Address::generate(&env));
        let limits = TokenLimits {
            min_stake: 10,
            max_stake: 5 * STAKE,
            max_manual_stake: STAKE,
        };
        let admin = Address::generate(&env);
        let id = env.register(
            StakeHabit,
            (
                admin.clone(),
                Address::generate(&env),
                Timing {
                    day_seconds: DAY,
                    invite_seconds: INVITE,
                    grace_seconds: GRACE,
                },
                vec![
                    &env,
                    TokenEntry {
                        token: asset.address(),
                        limits,
                    },
                ],
            ),
        );
        let creator = Address::generate(&env);
        let opponent = Address::generate(&env);
        let minter = StellarAssetClient::new(&env, &asset.address());
        minter.mint(&creator, &FUNDS);
        minter.mint(&opponent, &FUNDS);
        Setup {
            client: StakeHabitClient::new(&env, &id),
            token: TokenClient::new(&env, &asset.address()),
            secret: BytesN::from_array(&env, &[7; 32]),
            asset,
            admin,
            creator,
            opponent,
            env,
        }
    }

    /// Every challenge needs its own invitation secret.
    fn renew_secret(&mut self) {
        let mut bytes = self.secret.to_array();
        bytes[0] += 1;
        self.secret = BytesN::from_array(&self.env, &bytes);
    }

    fn params(&self, days: u32) -> ChallengeParams {
        ChallengeParams {
            token: self.asset.address(),
            stake_amount: STAKE,
            daily_target: 10_000,
            duration_days: days,
            verification: Verification::Manual,
            utc_offset_seconds: 3 * 3600,
            terms_hash: BytesN::from_array(&self.env, &[1; 32]),
            invite_hash: self
                .env
                .crypto()
                .sha256(&self.secret.clone().into())
                .to_bytes(),
        }
    }

    fn open(&self, days: u32) -> BytesN<32> {
        self.client
            .create_challenge(&self.creator, &self.params(days))
    }

    fn active(&self, days: u32) -> BytesN<32> {
        let id = self.open(days);
        self.client
            .join_challenge(&id, &self.opponent, &self.secret);
        id
    }

    fn at(&self, timestamp: u64) {
        self.env.ledger().set_timestamp(timestamp);
    }

    fn end(&self, id: &BytesN<32>) -> u64 {
        self.client.get_challenge(id).end_timestamp
    }

    fn submit(&self, id: &BytesN<32>, who: &Address, day: u32, success: bool) {
        self.client
            .submit_daily_result(id, who, &day, &success, &self.proof());
    }

    fn proof(&self) -> BytesN<32> {
        BytesN::from_array(&self.env, &[9; 32])
    }

    fn balances(&self) -> (i128, i128, i128) {
        (
            self.token.balance(&self.creator),
            self.token.balance(&self.opponent),
            self.token.balance(&self.client.address),
        )
    }

    fn block(&self, who: &Address) {
        self.asset.issuer().set_flag(IssuerFlags::RevocableFlag);
        StellarAssetClient::new(&self.env, &self.asset.address()).set_authorized(who, &false);
    }
}

#[test]
fn create_and_join_escrow_both_stakes() {
    let s = Setup::new();
    let id = s.open(10);
    assert_eq!(s.balances(), (FUNDS - STAKE, FUNDS, STAKE));
    assert_eq!(s.client.get_challenge(&id).status, Status::Open);

    s.client.join_challenge(&id, &s.opponent, &s.secret);
    assert_eq!(s.balances(), (FUNDS - STAKE, FUNDS - STAKE, 2 * STAKE));
    let challenge = s.client.get_challenge(&id);
    assert_eq!(challenge.status, Status::Active);
    // 10:00 UTC is 13:00 at UTC+3, so the next local midnight is 11 hours away.
    assert_eq!(challenge.start_timestamp, NOW + 11 * 3600);
    assert_eq!(challenge.end_timestamp, NOW + 11 * 3600 + 10 * DAY);
}

#[test]
fn start_is_next_midnight_for_negative_offset_and_exact_midnight() {
    assert_eq!(
        crate::next_day_start(NOW, DAY, -5 * 3600),
        Ok(NOW + 19 * 3600)
    );
    let midnight = NOW - 10 * 3600;
    assert_eq!(crate::next_day_start(midnight, DAY, 0), Ok(midnight + DAY));
}

#[test]
fn create_rejects_invalid_params() {
    let s = Setup::new();
    let check = |change: fn(&mut ChallengeParams), error: Error| {
        let mut params = s.params(10);
        change(&mut params);
        assert_eq!(
            s.client.try_create_challenge(&s.creator, &params),
            Err(Ok(error))
        );
    };
    check(|p| p.duration_days = 0, Error::InvalidDuration);
    check(|p| p.duration_days = 31, Error::InvalidDuration);
    check(|p| p.daily_target = 0, Error::InvalidTarget);
    check(|p| p.stake_amount = 9, Error::InvalidStake);
    check(|p| p.stake_amount = -1, Error::InvalidStake);
    check(|p| p.stake_amount = STAKE + 1, Error::InvalidStake);
    check(|p| p.utc_offset_seconds = 50_401, Error::InvalidUtcOffset);
    check(|p| p.utc_offset_seconds = i32::MIN, Error::InvalidUtcOffset);

    let mut params = s.params(10);
    params.token = Address::generate(&s.env);
    assert_eq!(
        s.client.try_create_challenge(&s.creator, &params),
        Err(Ok(Error::TokenNotAllowed))
    );
    // Automatic challenges use the higher limit.
    let mut params = s.params(10);
    params.verification = Verification::Automatic;
    params.stake_amount = 5 * STAKE;
    s.client.create_challenge(&s.creator, &params);
}

#[test]
fn create_rejects_a_used_invitation() {
    let s = Setup::new();
    let id = s.open(1);
    assert_eq!(id, s.params(1).invite_hash);
    assert_eq!(
        s.client.try_create_challenge(&s.opponent, &s.params(1)),
        Err(Ok(Error::ChallengeExists))
    );
    // Also after the first challenge is over.
    s.client.cancel_challenge(&id);
    assert_eq!(
        s.client.try_create_challenge(&s.creator, &s.params(1)),
        Err(Ok(Error::ChallengeExists))
    );
}

#[test]
fn join_rejects_invalid_attempts() {
    let s = Setup::new();
    let id = s.open(1);
    let wrong = BytesN::from_array(&s.env, &[8; 32]);
    assert_eq!(
        s.client.try_join_challenge(&id, &s.opponent, &wrong),
        Err(Ok(Error::InvalidInvite))
    );
    assert_eq!(
        s.client.try_join_challenge(&id, &s.creator, &s.secret),
        Err(Ok(Error::SameParticipant))
    );
    assert_eq!(
        s.client
            .try_join_challenge(&s.proof(), &s.opponent, &s.secret),
        Err(Ok(Error::ChallengeNotFound))
    );
    s.client.join_challenge(&id, &s.opponent, &s.secret);
    let third = Address::generate(&s.env);
    assert_eq!(
        s.client.try_join_challenge(&id, &third, &s.secret),
        Err(Ok(Error::InvalidStatus))
    );
}

#[test]
fn creator_cancels_open_challenge() {
    let s = Setup::new();
    let id = s.open(1);
    s.client.cancel_challenge(&id);
    assert_eq!(s.env.auths()[0].0, s.creator);
    assert_eq!(s.balances(), (FUNDS, FUNDS, 0));
    assert_eq!(
        s.client.try_cancel_challenge(&id),
        Err(Ok(Error::InvalidStatus))
    );
}

#[test]
fn only_creator_cancels_before_expiry_and_anyone_after() {
    let s = Setup::new();
    let id = s.open(1);
    s.env.set_auths(&[]);
    assert!(s.client.try_cancel_challenge(&id).is_err());
    s.at(NOW + INVITE);
    s.client.cancel_challenge(&id);
    assert_eq!(s.balances(), (FUNDS, FUNDS, 0));
}

#[test]
fn expired_invitation_cannot_be_joined() {
    let s = Setup::new();
    let id = s.open(1);
    s.at(NOW + INVITE);
    assert_eq!(
        s.client.try_join_challenge(&id, &s.opponent, &s.secret),
        Err(Ok(Error::InviteExpired))
    );
}

#[test]
fn active_challenge_cannot_be_cancelled() {
    let s = Setup::new();
    let id = s.active(1);
    s.at(NOW + INVITE);
    assert_eq!(
        s.client.try_cancel_challenge(&id),
        Err(Ok(Error::InvalidStatus))
    );
}

#[test]
fn results_follow_day_windows_and_are_final() {
    let s = Setup::new();
    let id = s.active(2);
    let start = s.client.get_challenge(&id).start_timestamp;
    let try_submit = |who: &Address, day: u32| {
        s.client
            .try_submit_daily_result(&id, who, &day, &true, &s.proof())
    };

    s.at(start + DAY - 1);
    assert_eq!(try_submit(&s.creator, 0), Err(Ok(Error::DayNotClosed)));
    s.at(start + DAY);
    assert_eq!(try_submit(&s.creator, 0), Ok(Ok(())));
    assert_eq!(try_submit(&s.creator, 0), Err(Ok(Error::ResultExists)));
    assert_eq!(try_submit(&s.creator, 1), Err(Ok(Error::DayNotClosed)));
    assert_eq!(try_submit(&s.creator, 2), Err(Ok(Error::InvalidDay)));
    let stranger = Address::generate(&s.env);
    assert_eq!(try_submit(&stranger, 0), Err(Ok(Error::NotParticipant)));
    s.at(s.end(&id) + GRACE);
    assert_eq!(try_submit(&s.creator, 1), Err(Ok(Error::SubmissionClosed)));

    let challenge = s.client.get_challenge(&id);
    assert_eq!((challenge.creator_score, challenge.opponent_score), (1, 0));
    assert!(s.client.get_result(&id, &s.creator, &0).unwrap().success);
}

#[test]
fn winner_takes_the_pool() {
    let s = Setup::new();
    let id = s.active(2);
    s.at(s.end(&id));
    s.submit(&id, &s.creator, 0, true);
    s.submit(&id, &s.creator, 1, false);
    s.submit(&id, &s.opponent, 0, true);
    assert_eq!(
        s.client.try_finalize_challenge(&id),
        Err(Ok(Error::NotFinalizable))
    );
    s.submit(&id, &s.opponent, 1, true);

    s.env.set_auths(&[]);
    s.client.finalize_challenge(&id);
    assert_eq!(s.balances(), (FUNDS - STAKE, FUNDS + STAKE, 0));
    assert_eq!(s.client.get_challenge(&id).status, Status::Settled);
    assert_eq!(
        s.client.try_finalize_challenge(&id),
        Err(Ok(Error::InvalidStatus))
    );
}

#[test]
fn tie_refunds_both() {
    let s = Setup::new();
    let id = s.active(1);
    s.at(s.end(&id));
    s.submit(&id, &s.creator, 0, true);
    s.submit(&id, &s.opponent, 0, true);
    s.client.finalize_challenge(&id);
    assert_eq!(s.balances(), (FUNDS, FUNDS, 0));
}

#[test]
fn missing_results_settle_after_grace() {
    let s = Setup::new();
    let id = s.active(3);
    s.at(s.end(&id) + GRACE - 1);
    assert_eq!(
        s.client.try_finalize_challenge(&id),
        Err(Ok(Error::NotFinalizable))
    );
    s.at(s.end(&id) + GRACE);
    s.client.finalize_challenge(&id);
    assert_eq!(s.balances(), (FUNDS, FUNDS, 0));
}

#[test]
fn blocked_recipient_does_not_block_the_other() {
    let s = Setup::new();
    let id = s.active(1);
    s.block(&s.creator);
    s.at(s.end(&id) + GRACE);
    s.client.finalize_challenge(&id);

    let token = s.asset.address();
    assert_eq!(s.balances(), (FUNDS - STAKE, FUNDS, STAKE));
    assert_eq!(s.client.get_claimable(&s.creator, &token), STAKE);
    assert!(s.client.try_claim(&s.creator, &token).is_err());
    assert_eq!(s.client.get_claimable(&s.creator, &token), STAKE);

    StellarAssetClient::new(&s.env, &token).set_authorized(&s.creator, &true);
    assert_eq!(s.client.claim(&s.creator, &token), STAKE);
    assert_eq!(s.balances(), (FUNDS, FUNDS, 0));
    assert_eq!(
        s.client.try_claim(&s.creator, &token),
        Err(Ok(Error::NothingToClaim))
    );
}

#[test]
fn escrow_covers_all_open_obligations() {
    let mut s = Setup::new();
    let token = s.asset.address();
    let settled = s.active(1);
    s.renew_secret();
    let running = s.active(30);
    s.renew_secret();
    let open = s.open(5);
    assert_eq!(s.token.balance(&s.client.address), 5 * STAKE);

    s.at(s.end(&settled));
    s.submit(&settled, &s.creator, 0, true);
    s.submit(&settled, &s.opponent, 0, false);
    s.block(&s.creator);
    s.client.finalize_challenge(&settled);
    // Pool of `settled` is claimable, `running` holds two stakes, `open` one.
    assert_eq!(s.client.get_claimable(&s.creator, &token), 2 * STAKE);
    assert_eq!(s.token.balance(&s.client.address), 5 * STAKE);

    s.at(NOW + INVITE);
    s.client.cancel_challenge(&open);
    assert_eq!(s.client.get_claimable(&s.creator, &token), 3 * STAKE);
    s.at(s.end(&running) + GRACE);
    s.client.finalize_challenge(&running);
    assert_eq!(s.client.get_claimable(&s.creator, &token), 4 * STAKE);
    assert_eq!(s.token.balance(&s.client.address), 4 * STAKE);
}

#[test]
fn pause_blocks_only_new_stakes() {
    let mut s = Setup::new();
    let active = s.active(1);
    s.renew_secret();
    let open = s.open(1);
    s.client.pause();
    assert_eq!(
        s.client.try_create_challenge(&s.creator, &s.params(1)),
        Err(Ok(Error::Paused))
    );
    assert_eq!(
        s.client.try_join_challenge(&open, &s.opponent, &s.secret),
        Err(Ok(Error::Paused))
    );
    s.client.cancel_challenge(&open);
    s.at(s.end(&active));
    s.submit(&active, &s.creator, 0, true);
    s.submit(&active, &s.opponent, 0, false);
    s.client.finalize_challenge(&active);
    assert_eq!(s.balances(), (FUNDS + STAKE, FUNDS - STAKE, 0));

    s.client.unpause();
    s.renew_secret();
    s.open(1);
}

#[test]
fn removed_token_does_not_affect_existing_challenges() {
    let s = Setup::new();
    let id = s.open(1);
    s.client.set_token(&s.asset.address(), &None);
    assert_eq!(
        s.client.try_create_challenge(&s.creator, &s.params(1)),
        Err(Ok(Error::TokenNotAllowed))
    );
    s.client.join_challenge(&id, &s.opponent, &s.secret);
    s.at(s.end(&id) + GRACE);
    s.client.finalize_challenge(&id);
    assert_eq!(s.balances(), (FUNDS, FUNDS, 0));
}

#[test]
fn privileged_calls_require_auth() {
    let mut s = Setup::new();
    let open = s.open(1);
    s.renew_secret();
    let id = s.active(1);
    s.at(s.end(&id));
    s.env.set_auths(&[]);
    let c = &s.client;
    assert!(c.try_pause().is_err());
    assert!(c.try_unpause().is_err());
    assert!(c.try_set_verifier(&s.creator).is_err());
    assert!(c.try_set_token(&s.asset.address(), &None).is_err());
    assert!(c.try_create_challenge(&s.creator, &s.params(1)).is_err());
    assert!(c.try_join_challenge(&open, &s.opponent, &s.secret).is_err());
    assert!(c
        .try_submit_daily_result(&id, &s.creator, &0, &true, &s.proof())
        .is_err());
}

/// With every signature mocked, a call that asks the wrong person still
/// passes, so this checks whose signature each call asked for.
#[test]
fn each_call_asks_the_right_person_to_sign() {
    let s = Setup::new();
    let signer = || {
        let auths = s.env.auths();
        assert_eq!(auths.len(), 1);
        auths[0].0.clone()
    };
    let id = s.open(1);
    assert_eq!(signer(), s.creator);
    s.client.join_challenge(&id, &s.opponent, &s.secret);
    assert_eq!(signer(), s.opponent);
    s.client.pause();
    assert_eq!(signer(), s.admin);
    s.client.unpause();
    assert_eq!(signer(), s.admin);
    s.client.set_token(&s.asset.address(), &None);
    assert_eq!(signer(), s.admin);
    s.client.set_verifier(&s.creator);
    assert_eq!(signer(), s.admin);
}

#[test]
fn results_are_authorized_by_the_current_verifier() {
    let s = Setup::new();
    let id = s.active(1);
    s.at(s.end(&id));
    let verifier = Address::generate(&s.env);
    s.client.set_verifier(&verifier);
    s.submit(&id, &s.creator, 0, true);
    let auths = s.env.auths();
    assert_eq!(auths.len(), 1);
    assert_eq!(auths[0].0, verifier);
}

/// Plays every combination of results over three days, 64 in total.
#[test]
fn every_outcome_pays_out_exactly_the_pool() {
    const DAYS: u32 = 3;
    for outcome in 0u32..1 << (2 * DAYS) {
        let s = Setup::new();
        let id = s.active(DAYS);
        s.at(s.end(&id));
        let (mut creator_score, mut opponent_score) = (0, 0);
        for day in 0..DAYS {
            let creator_met = outcome >> (2 * day) & 1 == 1;
            let opponent_met = outcome >> (2 * day + 1) & 1 == 1;
            s.submit(&id, &s.creator, day, creator_met);
            s.submit(&id, &s.opponent, day, opponent_met);
            creator_score += u32::from(creator_met);
            opponent_score += u32::from(opponent_met);
        }
        s.client.finalize_challenge(&id);

        let expected = match creator_score.cmp(&opponent_score) {
            core::cmp::Ordering::Greater => (FUNDS + STAKE, FUNDS - STAKE, 0),
            core::cmp::Ordering::Less => (FUNDS - STAKE, FUNDS + STAKE, 0),
            core::cmp::Ordering::Equal => (FUNDS, FUNDS, 0),
        };
        assert_eq!(s.balances(), expected, "outcome {outcome:06b}");
    }
}
