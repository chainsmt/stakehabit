-- CreateEnum
CREATE TYPE "SurveyChoice" AS ENUM ('duel', 'deposit', 'neither');

-- CreateTable
CREATE TABLE "survey_answers" (
    "user_id" UUID NOT NULL,
    "choice" "SurveyChoice" NOT NULL,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "survey_answers_pkey" PRIMARY KEY ("user_id")
);

-- AddForeignKey
ALTER TABLE "survey_answers" ADD CONSTRAINT "survey_answers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
