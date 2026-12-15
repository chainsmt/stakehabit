use soroban_sdk::{contracttype, Address, Env, IntoVal, TryFromVal, Val};

use crate::{
    error::Error,
    types::{Challenge, DailyResult, Timing, TokenLimits},
};

const DAY_IN_LEDGERS: u32 = 17_280;
/// Outlives the longest challenge: 30 days plus invitation and grace periods.
const TTL_EXTEND_TO: u32 = 90 * DAY_IN_LEDGERS;
const TTL_THRESHOLD: u32 = 60 * DAY_IN_LEDGERS;

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Admin,
    Verifier,
    Timing,
    Paused,
    NextId,
    Token(Address),
    Challenge(u64),
    Result(u64, Address, u32),
    Claimable(Address, Address),
}

pub fn extend_instance(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(TTL_THRESHOLD, TTL_EXTEND_TO);
}

fn set_persistent<V: IntoVal<Env, Val>>(env: &Env, key: &DataKey, value: &V) {
    let storage = env.storage().persistent();
    storage.set(key, value);
    storage.extend_ttl(key, TTL_THRESHOLD, TTL_EXTEND_TO);
}

fn get_persistent<V: TryFromVal<Env, Val>>(env: &Env, key: &DataKey) -> Option<V> {
    env.storage().persistent().get(key)
}

// Set by the constructor, so these always exist.
pub fn admin(env: &Env) -> Address {
    env.storage().instance().get(&DataKey::Admin).unwrap()
}

pub fn set_admin(env: &Env, admin: &Address) {
    env.storage().instance().set(&DataKey::Admin, admin);
}

pub fn verifier(env: &Env) -> Address {
    env.storage().instance().get(&DataKey::Verifier).unwrap()
}

pub fn set_verifier(env: &Env, verifier: &Address) {
    env.storage().instance().set(&DataKey::Verifier, verifier);
}

pub fn timing(env: &Env) -> Timing {
    env.storage().instance().get(&DataKey::Timing).unwrap()
}

pub fn set_timing(env: &Env, timing: &Timing) {
    env.storage().instance().set(&DataKey::Timing, timing);
}

pub fn is_paused(env: &Env) -> bool {
    env.storage()
        .instance()
        .get(&DataKey::Paused)
        .unwrap_or(false)
}

pub fn set_paused(env: &Env, paused: bool) {
    env.storage().instance().set(&DataKey::Paused, &paused);
}

pub fn token_limits(env: &Env, token: &Address) -> Option<TokenLimits> {
    env.storage().instance().get(&DataKey::Token(token.clone()))
}

pub fn set_token_limits(env: &Env, token: &Address, limits: &Option<TokenLimits>) {
    let key = DataKey::Token(token.clone());
    match limits {
        Some(limits) => env.storage().instance().set(&key, limits),
        None => env.storage().instance().remove(&key),
    }
}

pub fn next_id(env: &Env) -> Result<u64, Error> {
    let id: u64 = env.storage().instance().get(&DataKey::NextId).unwrap_or(1);
    let next = id.checked_add(1).ok_or(Error::Overflow)?;
    env.storage().instance().set(&DataKey::NextId, &next);
    Ok(id)
}

pub fn challenge(env: &Env, id: u64) -> Result<Challenge, Error> {
    get_persistent(env, &DataKey::Challenge(id)).ok_or(Error::ChallengeNotFound)
}

pub fn set_challenge(env: &Env, challenge: &Challenge) {
    set_persistent(env, &DataKey::Challenge(challenge.id), challenge);
}

pub fn result(env: &Env, id: u64, participant: &Address, day: u32) -> Option<DailyResult> {
    get_persistent(env, &DataKey::Result(id, participant.clone(), day))
}

pub fn set_result(env: &Env, id: u64, participant: &Address, day: u32, result: &DailyResult) {
    set_persistent(env, &DataKey::Result(id, participant.clone(), day), result);
}

pub fn claimable(env: &Env, recipient: &Address, token: &Address) -> i128 {
    get_persistent(env, &DataKey::Claimable(recipient.clone(), token.clone())).unwrap_or(0)
}

pub fn set_claimable(env: &Env, recipient: &Address, token: &Address, amount: i128) {
    let key = DataKey::Claimable(recipient.clone(), token.clone());
    if amount == 0 {
        env.storage().persistent().remove(&key);
    } else {
        set_persistent(env, &key, &amount);
    }
}
