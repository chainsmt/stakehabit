-- CreateTable
CREATE TABLE "relay_requests" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "succeeded" BOOLEAN NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "relay_requests_pkey" PRIMARY KEY ("id")
);
