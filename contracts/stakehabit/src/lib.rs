#![no_std]

mod error;
mod events;
mod storage;
mod types;

use soroban_sdk::{contract, contractimpl};

pub use error::Error;
pub use types::*;

#[contract]
pub struct StakeHabit;

#[contractimpl]
impl StakeHabit {}
