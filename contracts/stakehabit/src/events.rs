use soroban_sdk::{contractevent, Address, BytesN};

use crate::types::TokenLimits;

#[contractevent]
pub struct ChallengeCreated {
    #[topic]
    pub id: BytesN<32>,
    #[topic]
    pub creator: Address,
    pub token: Address,
    pub stake_amount: i128,
    pub join_deadline: u64,
}

#[contractevent]
pub struct ChallengeJoined {
    #[topic]
    pub id: BytesN<32>,
    #[topic]
    pub opponent: Address,
    pub start_timestamp: u64,
    pub end_timestamp: u64,
}

#[contractevent]
pub struct ChallengeCancelled {
    #[topic]
    pub id: BytesN<32>,
}

#[contractevent]
pub struct ResultSubmitted {
    #[topic]
    pub id: BytesN<32>,
    #[topic]
    pub participant: Address,
    pub day: u32,
    pub success: bool,
    pub proof_hash: BytesN<32>,
}

/// `winner` is empty for a tie.
#[contractevent]
pub struct ChallengeSettled {
    #[topic]
    pub id: BytesN<32>,
    pub winner: Option<Address>,
    pub creator_score: u32,
    pub opponent_score: u32,
    pub total_pool: i128,
}

/// A payout transfer failed and was credited for a later claim.
#[contractevent]
pub struct PayoutCredited {
    #[topic]
    pub recipient: Address,
    pub token: Address,
    pub amount: i128,
}

#[contractevent]
pub struct Claimed {
    #[topic]
    pub recipient: Address,
    pub token: Address,
    pub amount: i128,
}

#[contractevent]
pub struct VerifierSet {
    pub verifier: Address,
}

/// Empty `limits` means the token was removed.
#[contractevent]
pub struct TokenSet {
    #[topic]
    pub token: Address,
    pub limits: Option<TokenLimits>,
}

#[contractevent]
pub struct PausedSet {
    pub paused: bool,
}
