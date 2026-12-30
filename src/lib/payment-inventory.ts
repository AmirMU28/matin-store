import { Prisma } from "@prisma/client";

type Tx = Prisma.TransactionClient;

export async function lockVariants(tx: Tx, ids: string[]) {
    await tx.$queryRaw`
        SELECT "id" FROM "Variant" WHERE "id" IN (${Prisma.join(ids)})
        ORDER BY "id" FOR UPDATE
    `;
}

// Checkout and settlement must lock matching variants first. Storefront reads are advisory.
export async function reservedQuantities(tx: Tx, ids: string[], now: Date, omitOrder?: string) {
    const holds = await tx.orderItem.groupBy({
        by: ["variantId"],
        where: {
            variantId: { in: ids }, stockRequired: true,
            order: { id: { not: omitOrder }, status: "PENDING", refId: null, paymentExpiresAt: { gt: now } },
        },
        _sum: { quantity: true },
    });
    return new Map(holds.map((hold) => [hold.variantId, hold._sum.quantity ?? 0]));
}

export async function allocatePaidInventory(tx: Tx, orderId: string) {
    const items = await tx.orderItem.findMany({ where: { orderId }, select: { variantId: true, quantity: true, stockRequired: true } });
    if (!items.length) return false;
    const ids = [...new Set(items.map((item) => item.variantId))];
    await lockVariants(tx, ids);
    const variants = await tx.variant.findMany({
        where: { id: { in: ids } },
        select: { id: true, stockCount: true, product: { select: { availability: true } } },
    });
    const holds = await reservedQuantities(tx, ids, new Date(), orderId);
    const quantities = new Map<string, { required: number; sourced: number }>();
    const byId = new Map(variants.map((variant) => [variant.id, variant]));
    for (const item of items) {
        const variant = byId.get(item.variantId);
        if (!variant || item.quantity <= 0) return false;
        const required = item.stockRequired ?? (variant.product.availability !== "SOURCED");
        const demand = quantities.get(item.variantId) ?? { required: 0, sourced: 0 };
        demand[required ? "required" : "sourced"] += item.quantity;
        quantities.set(item.variantId, demand);
    }
    const deductions = [];
    for (const [id, demand] of quantities) {
        const free = Math.max(0, (byId.get(id)?.stockCount ?? 0) - (holds.get(id) ?? 0));
        if (demand.required > free) return false;
        const quantity = demand.required + Math.min(demand.sourced, free - demand.required);
        if (quantity) deductions.push({ id, quantity });
    }
    for (const { id, quantity } of deductions) {
        await tx.variant.update({ where: { id }, data: { stockCount: { decrement: quantity } } });
    }
    return true;
}
