-- DropIndex
DROP INDEX "challenges_contract_address_contract_challenge_id_key";

-- AlterTable
ALTER TABLE "challenges" DROP COLUMN "contract_challenge_id";
