CREATE TYPE "ProductAvailability" AS ENUM ('AVAILABLE', 'SOURCED', 'UNAVAILABLE');
ALTER TABLE "Product" ADD COLUMN "availability" "ProductAvailability" NOT NULL DEFAULT 'AVAILABLE';
ALTER TABLE "Order" ADD COLUMN "paidAt" TIMESTAMP(3), ADD COLUMN "carrier" TEXT, ADD COLUMN "trackingCode" TEXT;

CREATE TABLE "OrderEvent" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "status" "OrderStatus",
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OrderEvent_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "OrderEvent_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "OrderEvent_orderId_createdAt_idx" ON "OrderEvent"("orderId", "createdAt");
