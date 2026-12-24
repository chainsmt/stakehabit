#!/usr/bin/env bash
# Build command on Vercel (see vercel.json).
set -euo pipefail

pnpm --filter @stakehabit/api build
# Previews have no database of their own, so only production migrates. The
# old version keeps running until the build ends: migrations must suit both.
if [ "${VERCEL_ENV:-}" = production ]; then
  pnpm --filter @stakehabit/api db:deploy
fi
pnpm build
