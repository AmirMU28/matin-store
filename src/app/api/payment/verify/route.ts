import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { zarinpal } from "@/lib/zarinpal";

const requestSchema = z.object({
    authority: z.string().trim().min(1).max(128),
    status: z.string().max(32),
});

export async function POST(req: Request) {
    try {
        const parsed = requestSchema.safeParse(await req.json().catch(() => null));
        if (!parsed.success) {
            return NextResponse.json({ error: "اطلاعات پرداخت ناقص است." }, { status: 400 });
        }

        const { authority, status } = parsed.data;
        const order = await db.order.findUnique({
            where: { authority },
            include: { items: true },
        });
        if (!order || order.paymentGateway !== "ZARINPAL") {
            return NextResponse.json({ error: "سفارشی با این شناسه یافت نشد." }, { status: 404 });
        }
        if (order.refId) {
            return NextResponse.json({ success: true, refId: order.refId, orderNumber: order.orderNumber });
        }
        if (status !== "OK") {
            return NextResponse.json({ error: "درگاه پرداخت موفقی گزارش نکرد." }, { status: 400 });
        }

        const payment = await zarinpal.verify({ amount: order.totalAmount, authority });
        if (!payment.success || !payment.refId) {
            return NextResponse.json({ error: "پرداخت مورد تایید بانک قرار نگرفت." }, { status: 400 });
        }

        const refId = payment.refId;
        const recordedRef = await db.$transaction(async (tx) => {
            // The receipt is the payment marker, including after fulfillment status changes.
            const claimed = await tx.order.updateMany({
                where: { id: order.id, refId: null },
                data: { refId, paidAt: new Date() },
            });
            if (!claimed.count) {
                const recorded = await tx.order.findUniqueOrThrow({ where: { id: order.id } });
                return recorded.refId;
            }

            // A late confirmed payment can recover a locally expired order.
            await tx.order.updateMany({
                where: { id: order.id, status: { in: ["PENDING", "CANCELLED"] } },
                data: { status: "PAID" },
            });
            for (const item of order.items) {
                await tx.variant.update({
                    where: { id: item.variantId },
                    data: { stockCount: { decrement: item.quantity } },
                });
            }
            return refId;
        });

        return NextResponse.json({ success: true, refId: recordedRef, orderNumber: order.orderNumber });
    } catch {
        console.error("Payment verification failed");
        return NextResponse.json({ error: "خطای سرور در تایید پرداخت." }, { status: 500 });
    }
}
