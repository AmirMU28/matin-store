BEGIN;

-- Some older installations acquired these checkout fields through schema sync.
ALTER TABLE "Order"
    ADD COLUMN IF NOT EXISTS "authority" TEXT,
    ADD COLUMN IF NOT EXISTS "paymentGateway" TEXT,
    ADD COLUMN IF NOT EXISTS "refId" TEXT;
ALTER TABLE "OrderItem" ADD COLUMN IF NOT EXISTS "originalPrice" INTEGER;
ALTER TABLE "Product"
    ADD COLUMN IF NOT EXISTS "discountPercent" INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS "isArchived" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Variant" ADD COLUMN IF NOT EXISTS "discountPercent" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "User" ALTER COLUMN "passwordHash" DROP NOT NULL;

CREATE TABLE IF NOT EXISTS "OtpCode" (
    "id" TEXT PRIMARY KEY,
    "phoneNumber" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "isUsed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "Address" (
    "id" TEXT PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "receiver" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "province" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "postalCode" TEXT NOT NULL,
    "fullAddress" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Address_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "Address_userId_idx" ON "Address"("userId");
CREATE INDEX IF NOT EXISTS "OtpCode_phoneNumber_idx" ON "OtpCode"("phoneNumber");
CREATE UNIQUE INDEX IF NOT EXISTS "Order_authority_key" ON "Order"("authority");
CREATE UNIQUE INDEX IF NOT EXISTS "Order_refId_key" ON "Order"("refId");
CREATE INDEX IF NOT EXISTS "Order_createdAt_idx" ON "Order"("createdAt");

COMMIT;
