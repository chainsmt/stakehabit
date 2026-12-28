# Security

StakeHabit runs on Stellar Testnet only. Nobody outside the project has audited
the contract, the API, or the wallet code. Do not use any of it with real money.

## Report a problem

Open an issue that says only which part is affected, without the details, and we
will arrange a private way to send them. Then say what you did, what happened,
and how to repeat it.

## Who can do what

| Somebody who | Cannot | Because |
|---|---|---|
| is not one of the two players | receive any of the stakes | The contract pays the stored players only (`finalize_challenge`, `cancel_challenge`, `claim`) |
| finds an open challenge on Stellar | join it | Joining needs the secret from the invitation link. The contract stores only its hash |
| has joined | leave early with their stake | There is no function for that. Cancelling works only before someone joins |
| runs our server, or steals the verifier key | take the stakes, change a recorded day, report a day before it ends, or give a score to an outsider | The contract checks all four |
| holds the admin key | change a running challenge or move its stakes | The admin can set the verifier and the accepted tokens, and pause new challenges and joins. The contract has no function to replace its code |
| freezes one player's token balance | block the other player's payout | A failed payment is kept for its owner, who can claim it later |
| uses our fee sponsorship | have other transactions sponsored | `apps/api/src/relay/relay-policy.ts` allows a fixed list of calls |
| copies the database | sign in with a session from it | Only hashes of session tokens are stored |

`pnpm demo` tries eight of these attacks against a new contract on Testnet, and
`contracts/stakehabit/src/test.rs` covers the rest of the contract.

## What you still have to trust

- **Your friend.** Check-ins are self-reported and nobody verifies them.
- **Our server, for the score.** It holds the verifier key. If it is dishonest,
  it can record a wrong result once for each day and player, or record nothing.
  Unrecorded days count as missed. Players can catch it: **Check the score
  myself** reads the results from Stellar in the browser, recomputes each salted
  hash from the numbers on the page, and reports every difference. That shows a
  wrong result, but it cannot undo one. A new verifier can also be set by the admin
  key, which we hold.
- **The page you open.** A changed page could ask your Passkey to sign something
  else. Wallets have no spending limit yet.
- **Your own Passkeys.** Without a backup, a lost Passkey means a lost wallet.

If the server stops, nobody has to wait for us. One day after the end, anyone
can call `finalize_challenge`, and the days recorded until then decide.
