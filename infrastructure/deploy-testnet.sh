#!/usr/bin/env bash
# Deploys a contract to Stellar Testnet and prints its address.
#
# Usage: infrastructure/deploy-testnet.sh referee
#        REFEREE=C... infrastructure/deploy-testnet.sh production|practice|demo|smoke|showcase
#
# The referee contract becomes both the verifier and the admin of a StakeHabit
# contract. It has no function that uses the admin role, so nobody can change
# the verifier, pause the contract, or add tokens afterwards. Set VERIFIER and
# ADMIN to use keys instead, which only claim-test.sh needs.
#
# Pays with the local Stellar CLI identity `stakehabit-admin`, creating and
# funding it when missing.
set -euo pipefail

kind="${1:-}"
case "$kind" in
  referee) ;;
  production) day=86400 invite=172800 grace=86400 ;;
  practice)   day=60    invite=3600   grace=86400 ;;
  demo)       day=180   invite=3600   grace=180 ;;
  smoke)      day=45    invite=180    grace=120 ;;
  showcase)   day=30    invite=600    grace=86400 ;;
  *) echo "usage: $0 referee|production|practice|demo|smoke|showcase" >&2; exit 1 ;;
esac

xlm=CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC
usdc=CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA

cd "$(dirname "$0")/../contracts"

stellar keys address stakehabit-admin >/dev/null 2>&1 ||
  stellar keys generate stakehabit-admin --network testnet --fund >&2

if [ "$kind" = referee ]; then
  exec stellar contract deploy --wasm referee.wasm \
    --source stakehabit-admin --network testnet
fi
verifier="${VERIFIER:-${REFEREE:?Set REFEREE to the address of the referee contract}}"
admin="${ADMIN:-$REFEREE}"

# Limits: 1-100 XLM and 1-20 USDC, with 7 decimals.
stellar contract deploy \
  --wasm stakehabit.wasm \
  --source stakehabit-admin \
  --network testnet \
  -- \
  --admin "$admin" \
  --verifier "$verifier" \
  --timing "{\"day_seconds\":$day,\"invite_seconds\":$invite,\"grace_seconds\":$grace}" \
  --tokens "[
    {\"token\":\"$xlm\",\"limits\":{\"min_stake\":\"10000000\",\"max_stake\":\"1000000000\",\"max_manual_stake\":\"1000000000\"}},
    {\"token\":\"$usdc\",\"limits\":{\"min_stake\":\"10000000\",\"max_stake\":\"200000000\",\"max_manual_stake\":\"200000000\"}}
  ]"
