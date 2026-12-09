"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkOrderPayment, customerCancellationNote, paymentOrderSelect } from "@/lib/order-payment";
import { consumeRateLimit } from "@/lib/rate-limit";

export async function refreshPayment(orderId: string) {
    const userId = (await getServerSession(authOptions))?.user?.id;
    if (!userId || typeof orderId !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(orderId)) return;
    const order = await db.order.findUnique({
        where: { id: orderId, userId, paymentGateway: "ZARINPAL" }, select: paymentOrderSelect,
    });
    if (!order || !await consumeRateLimit("payment-status:" + userId, 12, 60_000)) return;
    await checkOrderPayment(order).catch(() => console.error("Payment status requires reconciliation"));
    revalidatePath("/payment/result");
    revalidatePath("/dashboard/orders/" + order.id);
}

export async function cancelPendingPayment(orderId: string) {
    const userId = (await getServerSession(authOptions))?.user?.id;
    if (!userId || typeof orderId !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(orderId)) return;
    if (!await consumeRateLimit("payment-cancel:" + userId, 12, 60_000)) return;
    const cancelled = await db.$transaction(async (tx) => {
        const result = await tx.order.updateMany({
            where: { id: orderId, userId, paymentGateway: "ZARINPAL", status: "PENDING", refId: null },
            data: { status: "CANCELLED" },
        });
        if (result.count) await tx.orderEvent.create({
            data: { orderId, status: "CANCELLED", note: customerCancellationNote },
        });
        return result.count;
    });
    if (cancelled) {
        revalidatePath("/dashboard/orders/" + orderId);
        revalidatePath("/dashboard/orders");
    }
}
