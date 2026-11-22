import { db } from "@/lib/db";

const pendingLifetimeMs = 15 * 60 * 1000;

export function expireUnpaidOrders(now = new Date(), orderId?: string) {
    return db.$transaction(async (tx) => {
        const expired = await tx.order.updateManyAndReturn({
            where: { id: orderId, status: "PENDING", refId: null, createdAt: { lte: new Date(now.getTime() - pendingLifetimeMs) } },
            data: { status: "CANCELLED" },
            select: { id: true },
        });
        if (expired.length) {
            await tx.orderEvent.createMany({
                data: expired.map(({ id }) => ({ orderId: id, status: "CANCELLED", note: "لغو خودکار پس از انقضای مهلت پرداخت", createdAt: now })),
            });
        }
        return { count: expired.length };
    });
}
