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
| runs our server, or steals its key | write or change a result, hold back a day that is signed on Stellar, or take the stakes | Only the referee contract can record results. It takes them from the players' signatures, and anyone can have a day counted |
| plays against you | sign in your name, or sign a day before it starts or after it ends | `check_in` needs the player's own Passkey and an open day |
| wants to change the rules | replace the referee, the accepted tokens, or the code | The admin is the referee contract, which has no function for that. No key is an admin, and neither contract can replace its code |
| freezes one player's token balance | block the other player's payout | A failed payment is kept for its owner, who can claim it later |
| uses our fee sponsorship | have other transactions sponsored | `apps/api/src/relay/relay-policy.ts` allows a fixed list of calls |
| copies the database | sign in with a session from it | Only hashes of session tokens are stored |

`pnpm demo` tries eleven attacks against new contracts on Testnet. The tests in
`contracts/stakehabit/src/test.rs` and `contracts/referee/src/test.rs` cover the
rest.

## What you still have to trust

- **Your friend.** Check-ins are self-reported. A signature proves who reported a
  day, and not that it is true. **Check the score myself** reads the results from
  Stellar in the browser, recomputes each salted hash from the numbers on the
  page, and reports every difference, for example a day that was signed as met
  with a number below the target.
- **Our server, for the numbers.** It stores them and shows them to your friend. It
  could show a wrong one, which the same check reveals.
- **Our server, to pass on your signature.** The app sends signed calls through our
  server, which has the fees paid. If it refused to pass one on, the app would show
  an error, and the day would count as missed unless it is signed before it ends. It cannot
  sign for you, and it cannot remove a signature that is on Stellar.
- **The page you open.** A changed page could ask your Passkey to sign something
  else. Wallets have no spending limit yet.
- **Your own Passkeys.** Without a backup, a lost Passkey means a lost wallet.

If the server stops, nobody has to wait for us. The signed days are on Stellar, so
anyone can call `close_day` for each day and then `finalize_challenge`. That has to
happen within one day after the end. Later, only the days counted until then
decide.

There is no owner key, so there is also nobody who could pause the contracts after
a mistake. We accept that on Testnet. Real money would need an audit first.

Challenges created before the referee was added on 29 December 2026 stay in the
earlier contracts. There, our server records the results with a key.
