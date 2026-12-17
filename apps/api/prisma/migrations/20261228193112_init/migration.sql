-- CreateEnum
CREATE TYPE "ChallengeStatus" AS ENUM ('draft', 'open', 'active', 'settled', 'cancelled');

-- CreateEnum
CREATE TYPE "ParticipantRole" AS ENUM ('creator', 'opponent');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wallets" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "contract_address" TEXT NOT NULL,
    "credential_id" TEXT NOT NULL,
    "public_key" BYTEA NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wallets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_nonces" (
    "nonce" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "auth_nonces_pkey" PRIMARY KEY ("nonce")
);

-- CreateTable
CREATE TABLE "sessions" (
    "token_hash" TEXT NOT NULL,
    "user_id" UUID NOT NULL,
    "expires_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("token_hash")
);

-- CreateTable
CREATE TABLE "challenges" (
    "id" UUID NOT NULL,
    "contract_address" TEXT NOT NULL,
    "contract_challenge_id" BIGINT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "daily_target" INTEGER NOT NULL,
    "target_unit" TEXT NOT NULL,
    "duration_days" INTEGER NOT NULL,
    "stake_amount" DECIMAL(39,0) NOT NULL,
    "token_address" TEXT NOT NULL,
    "verification_method" TEXT NOT NULL DEFAULT 'manual',
    "timezone" TEXT NOT NULL,
    "utc_offset_seconds" INTEGER NOT NULL,
    "terms_hash" TEXT NOT NULL,
    "invite_hash" TEXT NOT NULL,
    "join_deadline" TIMESTAMPTZ,
    "start_at" TIMESTAMPTZ,
    "end_at" TIMESTAMPTZ,
    "status" "ChallengeStatus" NOT NULL DEFAULT 'draft',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "challenges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "challenge_participants" (
    "id" UUID NOT NULL,
    "challenge_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "role" "ParticipantRole" NOT NULL,
    "successful_days" INTEGER NOT NULL DEFAULT 0,
    "joined_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "challenge_participants_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "wallets_user_id_key" ON "wallets"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "wallets_contract_address_key" ON "wallets"("contract_address");

-- CreateIndex
CREATE UNIQUE INDEX "wallets_credential_id_key" ON "wallets"("credential_id");

-- CreateIndex
CREATE UNIQUE INDEX "challenges_invite_hash_key" ON "challenges"("invite_hash");

-- CreateIndex
CREATE UNIQUE INDEX "challenges_contract_address_contract_challenge_id_key" ON "challenges"("contract_address", "contract_challenge_id");

-- CreateIndex
CREATE UNIQUE INDEX "challenge_participants_challenge_id_user_id_key" ON "challenge_participants"("challenge_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "challenge_participants_challenge_id_role_key" ON "challenge_participants"("challenge_id", "role");

-- AddForeignKey
ALTER TABLE "wallets" ADD CONSTRAINT "wallets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_participants" ADD CONSTRAINT "challenge_participants_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "challenges"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge_participants" ADD CONSTRAINT "challenge_participants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
