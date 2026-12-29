# Contributing

1. `pnpm install && pnpm bootstrap && pnpm dev` starts everything with your own
   Testnet contracts. It needs Node.js 22.18+, pnpm, and Docker or a PostgreSQL
   database in `DATABASE_URL`.
2. Make one change per pull request, with a test that fails without it.
3. Before you open it, run the checks that CI runs:

   ```bash
   pnpm lint && pnpm typecheck && pnpm test
   cd contracts && cargo fmt --check && cargo clippy --all-targets && cargo test
   ```

4. If you change a screen, look at it on a phone width and in both themes. The
   rules of the design are in [apps/web/DESIGN.md](apps/web/DESIGN.md).

Never commit keys. For a security problem, follow [SECURITY.md](SECURITY.md)
instead of opening an issue.
