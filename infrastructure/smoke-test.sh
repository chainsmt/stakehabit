#!/usr/bin/env bash
# Runs a full challenge against a `smoke` deployment on Testnet:
# create, cancel, create, join, check in, close the day, finalize.
#
# Usage: infrastructure/smoke-test.sh CONTRACT_ID REFEREE_CONTRACT_ID
set -euo pipefail

contract="${1:?usage: $0 CONTRACT_ID REFEREE_CONTRACT_ID}"
referee="${2:?usage: $0 CONTRACT_ID REFEREE_CONTRACT_ID}"
xlm=CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC
creator=stakehabit-smoke-creator
opponent=stakehabit-smoke-opponent
stake=50000000

invoke() { # source, function, args...
  local source="$1"; shift
  stellar contract invoke --id "${on:-$contract}" --source "$source" \
    --network testnet -- "$@" 2>/dev/null
}
escrow() {
  stellar contract invoke --id "$xlm" --source "$creator" --network testnet \
    -- balance --id "$contract" 2>/dev/null | tr -d '"'
}
expect() { # label, actual, expected
  [ "$2" = "$3" ] || { echo "FAIL $1: got '$2', expected '$3'" >&2; exit 1; }
  echo "ok   $1"
}

for key in "$creator" "$opponent"; do
  stellar keys address "$key" >/dev/null 2>&1 ||
    stellar keys generate "$key" --network testnet --fund >/dev/null 2>&1
done

# Every challenge needs its own secret; its hash identifies the challenge.
new_params() {
  secret=$(openssl rand -hex 32)
  hash=$(printf '%s' "$secret" | xxd -r -p | openssl dgst -sha256 -r | cut -d' ' -f1)
  params="{\"token\":\"$xlm\",\"stake_amount\":\"$stake\",\"daily_target\":1,
    \"duration_days\":1,\"verification\":0,\"utc_offset_seconds\":10800,
    \"terms_hash\":\"$hash\",\"invite_hash\":\"$hash\"}"
}
before=$(escrow)

new_params
id=$(invoke "$creator" create_challenge --creator "$creator" --params "$params" | tr -d '"')
expect "creator stake is escrowed" "$(escrow)" "$((before + stake))"
invoke "$creator" cancel_challenge --id "$id" >/dev/null
expect "cancel refunds the creator" "$(escrow)" "$before"

new_params
id=$(invoke "$creator" create_challenge --creator "$creator" --params "$params" | tr -d '"')
invoke "$opponent" join_challenge --id "$id" --opponent "$opponent" \
  --invite_secret "$secret" >/dev/null
expect "both stakes are escrowed" "$(escrow)" "$((before + 2 * stake))"

wait_until() { # challenge field
  local time wait
  time=$(invoke "$creator" get_challenge --id "$id" | jq -r ".$1")
  wait=$((time - $(date +%s) + 6))
  [ "$wait" -le 0 ] || sleep "$wait"
}
day=(--stakehabit "$contract" --id "$id" --day 0)

wait_until start_timestamp
on=$referee invoke "$creator" check_in "${day[@]}" --player "$creator" \
  --proof_hash "$hash" --met >/dev/null
on=$referee invoke "$opponent" check_in "${day[@]}" --player "$opponent" \
  --proof_hash "$hash" >/dev/null

wait_until end_timestamp
on=$referee invoke "$opponent" close_day "${day[@]}" >/dev/null
invoke "$opponent" finalize_challenge --id "$id" >/dev/null

challenge=$(invoke "$creator" get_challenge --id "$id")
expect "challenge is settled" "$(jq -r .status <<<"$challenge")" 2
expect "creator wins 1-0" "$(jq -r '"\(.creator_score)-\(.opponent_score)"' <<<"$challenge")" 1-0
expect "pool is paid out" "$(escrow)" "$before"
