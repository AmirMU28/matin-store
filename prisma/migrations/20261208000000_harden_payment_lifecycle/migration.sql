BEGIN;

ALTER TABLE "Order"
    ADD COLUMN "checkoutFingerprint" TEXT,
    ADD COLUMN "paymentExpiresAt" TIMESTAMP(3),
    ADD COLUMN "paymentRequestedAt" TIMESTAMP(3),
    ADD COLUMN "paymentCheckAfter" TIMESTAMP(3),
    ADD COLUMN "paymentCheckedAt" TIMESTAMP(3),
    ADD COLUMN "paymentSandbox" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "inventoryReviewRequired" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "OrderItem" ADD COLUMN "stockRequired" BOOLEAN;

CREATE INDEX "Order_userId_checkoutFingerprint_paymentExpiresAt_idx"
    ON "Order"("userId", "checkoutFingerprint", "paymentExpiresAt");
CREATE INDEX "Order_paymentCheckAfter_idx" ON "Order"("paymentCheckAfter");
CREATE INDEX "Order_status_paymentExpiresAt_idx" ON "Order"("status", "paymentExpiresAt");

UPDATE "Order"
SET "paymentCheckAfter" = CURRENT_TIMESTAMP AT TIME ZONE 'UTC'
WHERE "paymentGateway" = 'ZARINPAL'
    AND "authority" IS NOT NULL
    AND "refId" IS NULL
    AND "status" IN ('PENDING', 'CANCELLED')
    AND "createdAt" >= (CURRENT_TIMESTAMP AT TIME ZONE 'UTC') - INTERVAL '7 days';

COMMIT;
