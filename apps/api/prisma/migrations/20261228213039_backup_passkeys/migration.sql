-- CreateTable
CREATE TABLE "backup_passkeys" (
    "credential_id" TEXT NOT NULL,
    "wallet_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "birth" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "backup_passkeys_pkey" PRIMARY KEY ("credential_id")
);

-- AddForeignKey
ALTER TABLE "backup_passkeys" ADD CONSTRAINT "backup_passkeys_wallet_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "wallets"("id") ON DELETE CASCADE ON UPDATE CASCADE;
