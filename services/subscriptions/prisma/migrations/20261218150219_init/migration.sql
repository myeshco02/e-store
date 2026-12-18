-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "subscriptions";

-- CreateEnum
CREATE TYPE "subscriptions"."BoxType" AS ENUM ('ESPRESSO', 'FILTER');

-- CreateEnum
CREATE TYPE "subscriptions"."SubscriptionStatus" AS ENUM ('ACTIVE', 'IN_PROGRESS', 'PAUSED', 'ENDED');

-- CreateEnum
CREATE TYPE "subscriptions"."PauseReason" AS ENUM ('CUSTOMER', 'PAYMENT_FAILURE');

-- CreateEnum
CREATE TYPE "subscriptions"."PlannedChangeKind" AS ENUM ('BOX_COUNT', 'PAUSE', 'CANCELLATION');

-- CreateTable
CREATE TABLE "subscriptions"."subscriptions" (
    "id" UUID NOT NULL,
    "customer_id" UUID NOT NULL,
    "box_type" "subscriptions"."BoxType" NOT NULL,
    "box_count" INTEGER NOT NULL,
    "shipping_round" INTEGER NOT NULL,
    "recipient" TEXT NOT NULL,
    "street" TEXT NOT NULL,
    "postal_code" VARCHAR(6) NOT NULL,
    "city" TEXT NOT NULL,
    "status" "subscriptions"."SubscriptionStatus" NOT NULL,
    "pause_reason" "subscriptions"."PauseReason",
    "resume_deadline" DATE,
    "last_shipped_cycle" DATE,
    "realization_cycle" DATE,
    "planned_change_kind" "subscriptions"."PlannedChangeKind",
    "planned_change_box_count" INTEGER,

    CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "subscriptions_customer_id_idx" ON "subscriptions"."subscriptions"("customer_id");
