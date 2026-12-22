-- CreateTable
CREATE TABLE "job_leases" (
    "name" TEXT NOT NULL,
    "locked_until" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "job_leases_pkey" PRIMARY KEY ("name")
);
