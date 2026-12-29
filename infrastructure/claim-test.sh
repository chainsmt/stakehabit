#!/usr/bin/env bash
# Checks held payouts against a `smoke` deployment on Testnet whose verifier and
# admin are the keys `stakehabit-verifier` and `stakehabit-admin`: while the
# creator's token balance is frozen, a win and an expired invitation are paid
# into the contract. After unfreezing, the creator claims both.
#
# Usage: infrastructure/claim-test.sh CONTRACT_ID
#
# Issues its own token, because Testnet USDC cannot be frozen by us. Settles
# and refunds with the API's own code, because the Stellar CLI cannot raise the
# simulated write limit that these calls need. Needs apps/api/.env and a built
# API (`pnpm --filter @stakehabit/api build`).
set -euo pipefail

contract="${1:?usage: $0 CONTRACT_ID}"
issuer=stakehabit-test-issuer
creator=stakehabit-smoke-creator
opponent=stakehabit-smoke-opponent
stake=50000000
log=$(mktemp)
trap 'rm -f "$log"' EXIT

invoke() { # contract, source, function, args...
  local id="$1" source="$2"; shift 2
  stellar contract invoke --id "$id" --source "$source" \
    --network testnet -- "$@" 2>"$log" || { cat "$log" >&2; return 1; }
}
tx() { stellar tx new "$@" --network testnet >/dev/null 2>&1; }
balance() { invoke "$token" "$creator" balance --id "$creator" | tr -d '"'; }
expect() { # label, actual, expected
  [ "$2" = "$3" ] || { echo "FAIL $1: got '$2', expected '$3'" >&2; exit 1; }
  echo "ok   $1"
}

for key in "$issuer" "$creator" "$opponent"; do
  stellar keys address "$key" >/dev/null 2>&1 ||
    stellar keys generate "$key" --network testnet --fund >/dev/null 2>&1
done
asset="HABIT:$(stellar keys address "$issuer" 2>/dev/null)"
token=$(stellar contract id asset --asset "$asset" --network testnet 2>/dev/null)

tx set-options --source "$issuer" --set-revocable
stellar contract asset deploy --asset "$asset" --source "$issuer" \
  --network testnet >/dev/null 2>&1 || true # Exists after the first run.
for key in "$creator" "$opponent"; do
  tx change-trust --source "$key" --line "$asset"
  # Undoes the freeze of an interrupted run.
  invoke "$token" "$issuer" set_authorized --id "$key" --authorize >/dev/null
  invoke "$token" "$issuer" mint --to "$key" --amount "$((2 * stake))" >/dev/null
done
invoke "$contract" stakehabit-admin set_token --token "$token" --limits \
  '{"min_stake":"1","max_stake":"1000000000","max_manual_stake":"1000000000"}' \
  >/dev/null

claimable() {
  invoke "$contract" "$creator" get_claimable --recipient "$creator" \
    --token "$token" | tr -d '"'
}
claim() { invoke "$contract" "$creator" claim --recipient "$creator" --token "$token"; }
# Leftover of an interrupted run.
[ "$(claimable)" = 0 ] || claim >/dev/null

create() { # sets secret, hash
  secret=$(openssl rand -hex 32)
  hash=$(printf '%s' "$secret" | xxd -r -p | openssl dgst -sha256 -r | cut -d' ' -f1)
  invoke "$contract" "$creator" create_challenge --creator "$creator" \
    --params "{\"token\":\"$token\",\"stake_amount\":\"$stake\",\"daily_target\":1,
      \"duration_days\":1,\"verification\":0,\"utc_offset_seconds\":0,
      \"terms_hash\":\"$hash\",\"invite_hash\":\"$hash\"}" >/dev/null
}
get() { invoke "$contract" "$creator" get_challenge --id "$1" | jq -r "$2"; }
wait_until() {
  local seconds=$(($1 - $(date +%s) + 6))
  [ "$seconds" -le 0 ] || sleep "$seconds"
}
api() { # StellarService method, challenge
  (cd "$(dirname "$0")/../apps/api" && node --env-file=.env --input-type=module -e "
    import { StellarService } from './dist/stellar/stellar.service.js';
    const [contract, method, id] = process.argv.slice(1);
    await new StellarService({
      stakehabitContractId: contract,
      verifierSecret: process.env.VERIFIER_SECRET,
      relayerUrl: process.env.RELAYER_URL,
      relayerApiKey: process.env.RELAYER_API_KEY,
    })[method]({ contractAddress: contract, inviteHash: id });
    process.exit();" "$contract" "$1" "$2")
}

create
expired=$hash
create
won=$hash
invoke "$contract" "$opponent" join_challenge --id "$won" \
  --opponent "$opponent" --invite_secret "$secret" >/dev/null
invoke "$token" "$issuer" set_authorized --id "$creator" --authorize false >/dev/null
before=$(balance)

wait_until "$(get "$won" .end_timestamp)"
result=(submit_daily_result --id "$won" --day 0 --proof_hash "$won")
invoke "$contract" stakehabit-verifier "${result[@]}" --participant "$creator" --success >/dev/null
invoke "$contract" stakehabit-verifier "${result[@]}" --participant "$opponent" >/dev/null
api finalize "$won"
expect "the challenge settles although the winner is frozen" "$(get "$won" .status)" 2
expect "the pool is credited to the winner" "$(claimable)" "$((2 * stake))"
if claim >/dev/null 2>&1; then echo "FAIL a frozen winner could claim" >&2; exit 1; fi
expect "a failed claim keeps the credit" "$(claimable)" "$((2 * stake))"

wait_until "$(get "$expired" .join_deadline)"
api refundExpired "$expired"
expect "the expired invitation is cancelled" "$(get "$expired" .status)" 3
expect "its stake is credited as well" "$(claimable)" "$((3 * stake))"

invoke "$token" "$issuer" set_authorized --id "$creator" --authorize >/dev/null
claim >/dev/null
expect "the claim pays the creator" "$(balance)" "$((before + 3 * stake))"
expect "nothing is left to claim" "$(claimable)" 0

invoke "$contract" stakehabit-admin set_token --token "$token" >/dev/null
