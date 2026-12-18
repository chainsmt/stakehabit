-- CreateTable
CREATE TABLE "daily_checkins" (
    "id" UUID NOT NULL,
    "challenge_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "day_index" INTEGER NOT NULL,
    "measured_value" INTEGER,
    "note" TEXT NOT NULL DEFAULT '',
    "source" TEXT NOT NULL DEFAULT 'manual',
    "success" BOOLEAN,
    "proof_salt" TEXT,
    "proof_hash" TEXT,
    "submitted_at" TIMESTAMPTZ,
    "result_tx_hash" TEXT,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "daily_checkins_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "daily_checkins_challenge_id_user_id_day_index_key" ON "daily_checkins"("challenge_id", "user_id", "day_index");

-- AddForeignKey
ALTER TABLE "daily_checkins" ADD CONSTRAINT "daily_checkins_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "challenges"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_checkins" ADD CONSTRAINT "daily_checkins_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
