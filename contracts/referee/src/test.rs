extern crate std;

use soroban_sdk::{
    testutils::{Address as _, Events, Ledger, MockAuth, MockAuthInvoke},
    token::{StellarAssetClient, TokenClient},
    vec, Address, BytesN, Env, IntoVal,
};
use stakehabit::{
    ChallengeParams, StakeHabit, StakeHabitClient, Status, Timing, TokenEntry, TokenLimits,
    Verification,
};

use crate::{CheckIn, Error, Referee, RefereeClient};

const DAY: u64 = 86_400;
/// 2026-12-28 10:00:00 UTC
const NOW: u64 = 1_798_452_000;
const STAKE: i128 = 100_000_000;
const DAYS: u32 = 3;

struct Setup {
    env: Env,
    referee: RefereeClient<'static>,
    stakehabit: StakeHabitClient<'static>,
    token: TokenClient<'static>,
    creator: Address,
    opponent: Address,
    id: BytesN<32>,
}

impl Setup {
    /// A running challenge whose verifier and admin are the referee.
    fn new() -> Self {
        let env = Env::default();
        env.mock_all_auths();
        env.ledger().set_timestamp(NOW);
        let asset = env.register_stellar_asset_contract_v2(Address::generate(&env));
        let referee = env.register(Referee, ());
        let limits = TokenLimits {
            min_stake: 10,
            max_stake: STAKE,
            max_manual_stake: STAKE,
        };
        let timing = Timing {
            day_seconds: DAY,
            invite_seconds: DAY,
            grace_seconds: DAY,
        };
        let token = asset.address();
        let entry = TokenEntry {
            token: token.clone(),
            limits,
        };
        let stakehabit = env.register(
            StakeHabit,
            (referee.clone(), referee.clone(), timing, vec![&env, entry]),
        );
        let stakehabit = StakeHabitClient::new(&env, &stakehabit);
        let [creator, opponent] = [(); 2].map(|()| {
            let player = Address::generate(&env);
            StellarAssetClient::new(&env, &token).mint(&player, &STAKE);
            player
        });
        let secret = BytesN::from_array(&env, &[7; 32]);
        let id = stakehabit.create_challenge(
            &creator,
            &ChallengeParams {
                token: token.clone(),
                stake_amount: STAKE,
                daily_target: 20,
                duration_days: DAYS,
                verification: Verification::Manual,
                utc_offset_seconds: 3 * 3600,
                terms_hash: BytesN::from_array(&env, &[1; 32]),
                invite_hash: env.crypto().sha256(&secret.clone().into()).to_bytes(),
            },
        );
        stakehabit.join_challenge(&id, &opponent, &secret);
        Setup {
            referee: RefereeClient::new(&env, &referee),
            token: TokenClient::new(&env, &token),
            stakehabit,
            creator,
            opponent,
            id,
            env,
        }
    }

    fn start(&self) -> u64 {
        self.stakehabit.get_challenge(&self.id).start_timestamp
    }

    /// Moves to `seconds` after the start of the zero-based day.
    fn at(&self, day: u32, seconds: u64) {
        let time = self.start() + u64::from(day) * DAY + seconds;
        self.env.ledger().set_timestamp(time);
    }

    fn proof(&self, byte: u8) -> BytesN<32> {
        BytesN::from_array(&self.env, &[byte; 32])
    }

    fn check_in(&self, player: &Address, day: u32, met: bool) -> Result<(), Error> {
        let proof = self.proof(9);
        self.referee
            .try_check_in(
                &self.stakehabit.address,
                &self.id,
                player,
                &day,
                &met,
                &proof,
            )
            .map(|result| result.unwrap())
            .map_err(|error| error.unwrap())
    }

    fn close(&self, day: u32) -> Result<(), Error> {
        self.referee
            .try_close_day(&self.stakehabit.address, &self.id, &day)
            .map(|result| result.unwrap())
            .map_err(|error| error.unwrap())
    }
}

#[test]
fn the_signed_days_decide_who_is_paid() {
    let s = Setup::new();
    let plan = [(true, true), (true, false), (true, true)];
    for (day, (creator, opponent)) in (0..).zip(plan) {
        s.at(day, 60);
        s.check_in(&s.creator, day, creator).unwrap();
        s.check_in(&s.opponent, day, opponent).unwrap();
        s.at(day + 1, 0);
        s.close(day).unwrap();
    }
    s.stakehabit.finalize_challenge(&s.id);

    let challenge = s.stakehabit.get_challenge(&s.id);
    assert_eq!(challenge.status, Status::Settled);
    assert_eq!((challenge.creator_score, challenge.opponent_score), (3, 2));
    assert_eq!(s.token.balance(&s.creator), 2 * STAKE);
    assert_eq!(s.token.balance(&s.opponent), 0);
}

#[test]
fn closing_a_day_needs_no_signature() {
    let s = Setup::new();
    s.at(0, 60);
    s.check_in(&s.creator, 0, true).unwrap();
    s.at(1, 0);
    s.env.set_auths(&[]);
    s.close(0).unwrap();
    assert_eq!(s.stakehabit.get_challenge(&s.id).creator_score, 1);
}

#[test]
fn only_the_player_can_sign_a_check_in() {
    let s = Setup::new();
    s.at(0, 60);
    let proof = s.proof(9);
    let args = (&s.stakehabit.address, &s.id, &s.creator, 0u32, true, &proof).into_val(&s.env);
    // The opponent signs a check-in in the creator's name.
    s.env.mock_auths(&[MockAuth {
        address: &s.opponent,
        invoke: &MockAuthInvoke {
            contract: &s.referee.address,
            fn_name: "check_in",
            args,
            sub_invokes: &[],
        },
    }]);
    let forged =
        s.referee
            .try_check_in(&s.stakehabit.address, &s.id, &s.creator, &0, &true, &proof);
    assert!(forged.is_err());
    let stored = s
        .referee
        .get_check_in(&s.stakehabit.address, &s.id, &s.creator, &0);
    assert_eq!(stored, None);
}

#[test]
fn nobody_can_go_around_the_referee() {
    let s = Setup::new();
    s.at(1, 0);
    // No signature of a person helps, because the verifier is a contract.
    s.env.set_auths(&[]);
    let result = s
        .stakehabit
        .try_submit_daily_result(&s.id, &s.creator, &0, &true, &s.proof(9));
    assert!(result.is_err());
    assert!(s
        .stakehabit
        .try_set_verifier(&Address::generate(&s.env))
        .is_err());
}

#[test]
fn a_day_without_a_check_in_is_missed() {
    let s = Setup::new();
    s.at(1, 0);
    s.close(0).unwrap();
    for player in [&s.creator, &s.opponent] {
        let result = s.stakehabit.get_result(&s.id, player, &0).unwrap();
        assert!(!result.success);
        assert_eq!(result.proof_hash, s.proof(0));
    }
}

#[test]
fn the_last_check_in_of_a_day_counts() {
    let s = Setup::new();
    s.at(0, 0);
    s.check_in(&s.creator, 0, true).unwrap();
    s.at(0, DAY - 1);
    s.check_in(&s.creator, 0, false).unwrap();
    s.at(1, 0);
    s.close(0).unwrap();
    let result = s.stakehabit.get_result(&s.id, &s.creator, &0).unwrap();
    assert!(!result.success);
}

#[test]
fn a_check_in_is_only_possible_while_its_day_is_open() {
    let s = Setup::new();
    // The first day starts at the next midnight.
    assert_eq!(s.check_in(&s.creator, 0, true), Err(Error::DayNotOpen));
    s.at(1, 0);
    for day in [0, 2, DAYS] {
        assert_eq!(s.check_in(&s.creator, day, true), Err(Error::DayNotOpen));
    }
    s.check_in(&s.creator, 1, true).unwrap();
    s.at(DAYS, 0);
    let last = DAYS - 1;
    assert_eq!(s.check_in(&s.creator, last, true), Err(Error::DayNotOpen));
}

#[test]
fn outsiders_cannot_check_in() {
    let s = Setup::new();
    s.at(0, 60);
    let eve = Address::generate(&s.env);
    assert_eq!(s.check_in(&eve, 0, true), Err(Error::NotParticipant));
}

#[test]
fn a_day_is_closed_once_and_only_after_it_ends() {
    let s = Setup::new();
    s.at(0, DAY - 1);
    assert_eq!(s.close(0), Err(Error::DayNotClosed));
    s.at(1, 0);
    s.close(0).unwrap();
    assert_eq!(s.close(0), Err(Error::ResultExists));
    assert_eq!(s.close(DAYS), Err(Error::InvalidDay));
    // Both days that are left, long after the end.
    s.at(DAYS + 1, 0);
    assert_eq!(s.close(1), Err(Error::SubmissionClosed));
}

#[test]
fn unknown_and_settled_challenges_are_refused() {
    let mut s = Setup::new();
    s.at(DAYS + 1, 0);
    s.stakehabit.finalize_challenge(&s.id);
    assert_eq!(s.close(0), Err(Error::InvalidStatus));
    assert_eq!(s.check_in(&s.creator, 0, true), Err(Error::InvalidStatus));
    s.id = s.proof(3);
    assert_eq!(s.close(0), Err(Error::ChallengeNotFound));
}

#[test]
fn a_check_in_is_public() {
    let s = Setup::new();
    s.at(0, 60);
    s.check_in(&s.creator, 0, true).unwrap();
    let events = s.env.events().all().filter_by_contract(&s.referee.address);
    assert_eq!(events.events().len(), 1);
    let stored = s
        .referee
        .get_check_in(&s.stakehabit.address, &s.id, &s.creator, &0);
    let proof_hash = s.proof(9);
    assert_eq!(
        stored,
        Some(CheckIn {
            met: true,
            proof_hash
        })
    );
}
