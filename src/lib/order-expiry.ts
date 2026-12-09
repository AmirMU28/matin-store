import { db } from "@/lib/db";
import { paymentLifetime } from "@/lib/checkout-order";

export function expireUnpaidOrders(now = new Date(), orderId?: string) {
    return db.$transaction(async (tx) => {
        const expired = await tx.order.updateManyAndReturn({
            where: {
                id: orderId, status: "PENDING", refId: null,
                OR: [{ paymentExpiresAt: { lte: now } },
                    { paymentExpiresAt: null, createdAt: { lte: new Date(+now - paymentLifetime) } }],
            },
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
