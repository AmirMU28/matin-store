import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { allocatePaidInventory } from "@/lib/payment-inventory";
import { gatewayConfig, isPaymentAuthority, verifyPayment } from "@/lib/zarinpal";

export const paymentCheckWindow = 7 * 24 * 60 * 60_000;
export const customerCancellationNote = "لغو سفارش پرداخت‌نشده توسط مشتری";
const checkInterval = 30_000;
const payableStates = ["PENDING", "CANCELLED"] as const;
export const paymentOrderSelect = {
    id: true, userId: true, authority: true, refId: true, status: true, createdAt: true,
    paymentSandbox: true, totalAmount: true,
} satisfies Prisma.OrderSelect;
type PaymentOrder = Prisma.OrderGetPayload<{ select: typeof paymentOrderSelect }>;

const orderAtGateway = {
    paymentGateway: "ZARINPAL", authority: { not: null }, refId: null, status: { in: [...payableStates] },
} satisfies Prisma.OrderWhereInput;

function nextCheck(createdAt: Date, now: Date) {
    const age = +now - +createdAt;
    if (age >= paymentCheckWindow) return null;
    const minute = 60_000;
    const interval = age < 20 * minute ? minute : age < 4 * 60 * minute ? 10 * minute : 60 * minute;
    return new Date(Math.min(+now + interval, +createdAt + paymentCheckWindow));
}

async function recordPayment(order: PaymentOrder, authority: string, reference: string) {
    const refId = order.paymentSandbox ? "sandbox:" + reference : reference;
    return db.$transaction(async (tx) => {
        const [current] = await tx.$queryRaw<{ status: string; refId: string | null }[]>`
            SELECT "status", "refId" FROM "Order" WHERE "id" = ${order.id} AND "authority" = ${authority} FOR UPDATE
        `;
        if (!current || current.refId || (current.status !== "PENDING" && current.status !== "CANCELLED")) return false;
        const manualCancellation = current.status === "CANCELLED" && Boolean(await tx.orderEvent.findFirst({
            where: { orderId: order.id, status: "CANCELLED", OR: [{ note: null }, { note: customerCancellationNote }] },
            select: { id: true },
        }));
        const allocated = !manualCancellation && await allocatePaidInventory(tx, order.id);
        await tx.order.update({
            where: { id: order.id },
            data: { status: "PAID", refId, paidAt: new Date(), inventoryReviewRequired: !allocated, paymentCheckAfter: null },
        });
        if (!allocated) {
            await tx.orderEvent.create({
                data: { orderId: order.id, note: manualCancellation
                    ? "پرداخت پس از لغو دستی تأیید شد. پیش از آماده‌سازی با مشتری هماهنگ کنید."
                    : "پرداخت تأیید شد و تخصیص کامل موجودی ممکن نبود. سفارش نیاز به بررسی دارد." },
            });
        }
        return true;
    }, { timeout: 10_000 });
}

export async function checkOrderPayment(order: PaymentOrder, dueOnly = false, now = new Date()) {
    if (order.refId || !isPaymentAuthority(order.authority) || (order.status !== "PENDING" && order.status !== "CANCELLED")) {
        return "skipped";
    }
    const gateway = gatewayConfig(order.paymentSandbox);
    if (!gateway) return "unavailable";
    const claimed = await db.order.updateMany({
        where: { ...orderAtGateway, id: order.id, authority: order.authority,
            paymentCheckAfter: dueOnly ? { lte: now } : undefined,
            OR: [{ paymentCheckedAt: null }, { paymentCheckedAt: { lte: new Date(+now - checkInterval) } }] },
        data: { paymentCheckedAt: now, paymentCheckAfter: nextCheck(order.createdAt, now) },
    });
    if (!claimed.count) return "skipped";
    const reference = await verifyPayment(gateway, order.totalAmount, order.authority);
    if (!reference) return "unconfirmed";
    return await recordPayment(order, order.authority, reference) ? "confirmed" : "skipped";
}

export async function reconcileDuePayments(now: Date) {
    const modes = [false, true].filter((sandbox) => gatewayConfig(sandbox));
    if (!modes.length) return { checked: 0, confirmed: 0, errors: 0 };
    const due = await db.order.findMany({
        where: { ...orderAtGateway, paymentSandbox: modes.length === 1 ? modes[0] : undefined,
            paymentCheckAfter: { lte: now }, createdAt: { gte: new Date(+now - paymentCheckWindow - 5 * 60_000) } },
        orderBy: [{ paymentCheckAfter: "asc" }, { id: "asc" }], take: 16, select: paymentOrderSelect,
    });
    let confirmed = 0;
    let errors = 0;
    for (let i = 0; i < due.length; i += 4) {
        const results = await Promise.allSettled(due.slice(i, i + 4).map((order) => checkOrderPayment(order, true, now)));
        confirmed += results.filter((result) => result.status === "fulfilled" && result.value === "confirmed").length;
        errors += results.filter((result) => result.status === "rejected" || result.value === "unavailable").length;
    }
    return { checked: due.length, confirmed, errors };
}

export async function resolveInventoryReview(orderId: string) {
    return db.$transaction(async (tx) => {
        const [order] = await tx.$queryRaw<{ id: string }[]>`
            SELECT "id" FROM "Order"
            WHERE "id" = ${orderId} AND "status" = 'PAID' AND "refId" IS NOT NULL AND "inventoryReviewRequired"
            FOR UPDATE
        `;
        if (!order || !await allocatePaidInventory(tx, orderId)) return false;
        await tx.order.update({ where: { id: orderId }, data: { inventoryReviewRequired: false } });
        await tx.orderEvent.create({ data: { orderId, note: "موجودی سفارش تخصیص داده شد و آماده‌سازی دوباره مجاز است." } });
        return true;
    }, { timeout: 10_000 });
}
