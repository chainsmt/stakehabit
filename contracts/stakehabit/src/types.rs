use soroban_sdk::{contracttype, Address, BytesN};

/// Timing settings. Fixed at deployment.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Timing {
    pub day_seconds: u64,
    pub invite_seconds: u64,
    pub grace_seconds: u64,
}

/// Stake limits of an allowlisted token, in its smallest unit.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct TokenLimits {
    pub min_stake: i128,
    pub max_stake: i128,
    /// Upper limit for self-reported (manual) challenges.
    pub max_manual_stake: i128,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct TokenEntry {
    pub token: Address,
    pub limits: TokenLimits,
}

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Verification {
    Manual = 0,
    Automatic = 1,
}

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Status {
    Open = 0,
    Active = 1,
    Settled = 2,
    Cancelled = 3,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct ChallengeParams {
    pub token: Address,
    pub stake_amount: i128,
    pub daily_target: u64,
    pub duration_days: u32,
    pub verification: Verification,
    pub utc_offset_seconds: i32,
    /// Hash of the off-chain title, description, and category.
    pub terms_hash: BytesN<32>,
    /// SHA-256 of the 32-byte invitation secret. Also identifies the challenge,
    /// so concurrent creations never compete for the same storage entry.
    pub invite_hash: BytesN<32>,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Challenge {
    pub creator: Address,
    pub opponent: Option<Address>,
    pub params: ChallengeParams,
    pub join_deadline: u64,
    /// Zero until the opponent joins.
    pub start_timestamp: u64,
    /// Zero until the opponent joins.
    pub end_timestamp: u64,
    pub creator_score: u32,
    pub opponent_score: u32,
    pub results_submitted: u32,
    pub status: Status,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct DailyResult {
    pub success: bool,
    pub proof_hash: BytesN<32>,
}
