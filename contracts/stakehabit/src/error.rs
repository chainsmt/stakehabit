use soroban_sdk::contracterror;

#[contracterror]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    InvalidTiming = 1,
    InvalidLimits = 2,
    Paused = 3,
    TokenNotAllowed = 4,
    InvalidStake = 5,
    InvalidDuration = 6,
    InvalidTarget = 7,
    InvalidUtcOffset = 8,
    ChallengeNotFound = 9,
    InvalidStatus = 10,
    InviteExpired = 11,
    InvalidInvite = 12,
    SameParticipant = 13,
    NotParticipant = 14,
    InvalidDay = 15,
    DayNotClosed = 16,
    SubmissionClosed = 17,
    ResultExists = 18,
    NotFinalizable = 19,
    NothingToClaim = 20,
    Overflow = 21,
    ChallengeExists = 22,
}
