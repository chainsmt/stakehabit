#!/usr/bin/env bash
# Buys Testnet USDC with test XLM and sends it to a wallet.
#
# Usage: infrastructure/send-test-usdc.sh ADDRESS AMOUNT
#
# Uses the local Stellar CLI identity `stakehabit-smoke-creator`, creating and
# funding it when missing.
set -euo pipefail

recipient="${1:?usage: $0 ADDRESS AMOUNT}"
units="$((${2:?usage: $0 ADDRESS AMOUNT} * 10000000))"
key=stakehabit-smoke-creator
usdc=USDC:GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5
contract=CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA

stellar keys address "$key" >/dev/null 2>&1 ||
  stellar keys generate "$key" --network testnet --fund >&2
address=$(stellar keys address "$key")

stellar tx new change-trust --source "$key" --network testnet \
  --line "$usdc" >/dev/null
# Pays at most 5 XLM per USDC.
stellar tx new path-payment-strict-receive --source "$key" --network testnet \
  --send-asset native --send-max "$((units * 5))" --destination "$address" \
  --dest-asset "$usdc" --dest-amount "$units" >/dev/null
stellar contract invoke --id "$contract" --source "$key" --network testnet \
  -- transfer --from "$address" --to "$recipient" --amount "$units" >/dev/null
echo "Sent $2 USDC to $recipient"
