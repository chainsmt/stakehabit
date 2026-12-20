-- CreateTable
CREATE TABLE "chain_events" (
    "id" TEXT NOT NULL,
    "contract_address" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "invite_hash" TEXT,
    "tx_hash" TEXT NOT NULL,
    "occurred_at" TIMESTAMPTZ NOT NULL,
    "payload" JSONB NOT NULL,

    CONSTRAINT "chain_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "event_cursors" (
    "contract_address" TEXT NOT NULL,
    "cursor" TEXT NOT NULL,

    CONSTRAINT "event_cursors_pkey" PRIMARY KEY ("contract_address")
);

-- CreateIndex
CREATE INDEX "chain_events_invite_hash_idx" ON "chain_events"("invite_hash");
