#!/usr/bin/env bash
# Deploys the StakeHabit contract to Stellar Testnet and prints its address.
#
# Usage: infrastructure/deploy-testnet.sh production|practice|demo|smoke|showcase
#
# Uses the local Stellar CLI identities `stakehabit-admin` and
# `stakehabit-verifier`, creating and funding them when missing. Set VERIFIER to
# use another identity for the verifier.
set -euo pipefail

case "${1:-}" in
  production) day=86400 invite=172800 grace=86400 ;;
  practice)   day=60    invite=3600   grace=86400 ;;
  demo)       day=180   invite=3600   grace=180 ;;
  smoke)      day=45    invite=180    grace=120 ;;
  showcase)   day=20    invite=600    grace=86400 ;;
  *) echo "usage: $0 production|practice|demo|smoke|showcase" >&2; exit 1 ;;
esac

xlm=CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC
usdc=CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA

verifier="${VERIFIER:-stakehabit-verifier}"

cd "$(dirname "$0")/../contracts"

for key in stakehabit-admin "$verifier"; do
  stellar keys address "$key" >/dev/null 2>&1 ||
    stellar keys generate "$key" --network testnet --fund >&2
done

stellar contract build >&2

# Limits: 1-100 XLM and 1-20 USDC, with 7 decimals.
stellar contract deploy \
  --wasm target/wasm32v1-none/release/stakehabit.wasm \
  --source stakehabit-admin \
  --network testnet \
  -- \
  --admin stakehabit-admin \
  --verifier "$verifier" \
  --timing "{\"day_seconds\":$day,\"invite_seconds\":$invite,\"grace_seconds\":$grace}" \
  --tokens "[
    {\"token\":\"$xlm\",\"limits\":{\"min_stake\":\"10000000\",\"max_stake\":\"1000000000\",\"max_manual_stake\":\"1000000000\"}},
    {\"token\":\"$usdc\",\"limits\":{\"min_stake\":\"10000000\",\"max_stake\":\"200000000\",\"max_manual_stake\":\"200000000\"}}
  ]"
