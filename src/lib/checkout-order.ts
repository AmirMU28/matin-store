import { createHash, randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { lockVariants, reservedQuantities } from "@/lib/payment-inventory";
import { discountedPrice } from "@/lib/product-pricing";
import { saleQuantityLimit } from "@/lib/sale-quantity";
import { gatewayTimeout } from "@/lib/zarinpal";

export const paymentLifetime = 15 * 60_000;
export const checkoutSchema = z.object({
    requestId: z.uuid(),
    expectedTotal: z.number().int().positive().max(2147483647),
    items: z.array(z.object({
        id: z.string().trim().min(1).max(128),
        quantity: z.number().int().positive().max(2147483647),
    })).min(1).max(100),
    receiver: z.string().trim().min(1).max(120),
    phone: z.string().trim().regex(/^09\d{9}$/),
    province: z.string().trim().min(1).max(100),
    city: z.string().trim().min(1).max(100),
    address: z.string().trim().min(1).max(1000),
    postalCode: z.string().trim().regex(/^(?:\d{10})?$/).default(""),
});

type Checkout = z.infer<typeof checkoutSchema>;
type Tx = Prisma.TransactionClient;
type Prepared =
    | { kind: "ready"; authority: string; id: string }
    | { kind: "create"; id: string; amount: number; claim: Date }
    | { kind: "quote"; total: number }
    | { kind: "waiting" | "paid" | "ended" | "changed" }
    | { kind: "invalid"; message: string };

class RejectedQuote extends Error {
    constructor(readonly result: Extract<Prepared, { kind: "invalid" | "quote" }>) {
        super("Checkout quote rejected");
    }
}

const orderSelect = { id: true, authority: true, status: true, totalAmount: true, refId: true, createdAt: true,
    paymentExpiresAt: true, paymentRequestedAt: true, paymentSandbox: true, checkoutFingerprint: true } satisfies Prisma.OrderSelect;
type ExistingOrder = Prisma.OrderGetPayload<{ select: typeof orderSelect }>;

export function checkoutDeadline(order: { createdAt: Date; paymentExpiresAt: Date | null }) {
    return order.paymentExpiresAt ?? new Date(+order.createdAt + paymentLifetime);
}

async function prepareExisting(tx: Tx, order: ExistingOrder, fingerprint: string, sandbox: boolean, now: Date): Promise<Prepared> {
    if (order.checkoutFingerprint && order.checkoutFingerprint !== fingerprint) return { kind: "changed" };
    if (order.refId) return { kind: "paid" };
    if (order.status !== "PENDING" || checkoutDeadline(order) <= now || order.paymentSandbox !== sandbox) return { kind: "ended" };
    if (order.authority) return { kind: "ready", authority: order.authority, id: order.id };
    if (!order.checkoutFingerprint) return { kind: "ended" };
    const changed = await tx.order.updateMany({
        where: { id: order.id, status: "PENDING", authority: null, refId: null,
            OR: [{ paymentRequestedAt: null }, { paymentRequestedAt: { lte: new Date(+now - 2 * gatewayTimeout) } }] },
        data: { paymentRequestedAt: now },
    });
    return changed.count ? { kind: "create", id: order.id, amount: order.totalAmount, claim: now } : { kind: "waiting" };
}

async function resolveVariants(tx: Tx, ordered: Checkout["items"]) {
    const ids = ordered.map(({ id }) => id);
    const direct = new Set((await tx.variant.findMany({ where: { id: { in: ids } }, select: { id: true } })).map(({ id }) => id));
    const resolved = new Map<string, number>();
    for (const item of ordered) {
        let variantId = item.id;
        if (!direct.has(item.id)) {
            const product = await tx.product.findFirst({
                where: { id: item.id, isArchived: false, availability: { not: "UNAVAILABLE" } },
                select: { id: true, stock: true, basePrice: true, availability: true,
                    variants: { orderBy: [{ isActive: "desc" }, { id: "asc" }], take: 1, select: { id: true } } },
            });
            if (!product) return null;
            if (!product.variants.length && product.availability === "AVAILABLE" && product.stock <= 0) return null;
            const variant = product.variants[0] ?? await tx.variant.upsert({
                where: { sku: "DEFAULT-" + product.id }, update: {},
                create: { productId: product.id, sku: "DEFAULT-" + product.id, price: product.basePrice, stockCount: Math.max(0, product.stock) },
                select: { id: true },
            });
            variantId = variant.id;
        }
        const quantity = (resolved.get(variantId) ?? 0) + item.quantity;
        if (quantity > 2147483647) return null;
        resolved.set(variantId, quantity);
    }
    return resolved;
}

export async function prepareCheckout(userId: string, input: Checkout, sandbox: boolean): Promise<Prepared> {
    const { requestId, items, expectedTotal, receiver, phone, province, city, address, postalCode } = input;
    const requested = new Map<string, number>();
    for (const { id, quantity } of items) requested.set(id, (requested.get(id) ?? 0) + quantity);
    const ordered = [...requested].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([id, quantity]) => ({ id, quantity }));
    const hash = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
    const id = hash([userId, requestId]);
    const fingerprint = hash([userId, ordered, expectedTotal, receiver, phone, province, city, address, postalCode]);

    return db.$transaction<Prepared>(async (tx) => {
        const [user] = await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "User" WHERE "id" = ${userId} FOR UPDATE`;
        if (!user) return { kind: "invalid", message: "حساب کاربری برای ثبت سفارش در دسترس نیست." };
        const now = new Date();
        const previous = await tx.order.findUnique({ where: { id }, select: orderSelect })
            ?? await tx.order.findFirst({
                where: { userId, checkoutFingerprint: fingerprint, status: "PENDING", refId: null, paymentExpiresAt: { gt: now }, paymentSandbox: sandbox },
                orderBy: [{ createdAt: "desc" }, { id: "asc" }], select: orderSelect,
            });
        if (previous) return prepareExisting(tx, previous, fingerprint, sandbox, now);
        const pending = await tx.order.count({
            where: { userId, paymentSandbox: sandbox, status: "PENDING", refId: null, paymentExpiresAt: { gt: now } },
        });
        if (pending >= 2) return { kind: "invalid", message: "دو سفارش در انتظار پرداخت دارید. از حساب کاربری آن‌ها را پیگیری کنید." };

        const resolved = await resolveVariants(tx, ordered);
        if (!resolved?.size) throw new RejectedQuote({ kind: "invalid", message: "یک یا چند قلم سبد خرید قابل سفارش نیست." });
        const ids = [...resolved.keys()];
        await lockVariants(tx, ids);
        const variants = await tx.variant.findMany({ where: { id: { in: ids } }, include: { product: true } });
        if (variants.length !== ids.length) throw new RejectedQuote({ kind: "invalid", message: "یک یا چند قلم سبد خرید قابل سفارش نیست." });
        const pricedAt = new Date();
        const held = await reservedQuantities(tx, ids, pricedAt);
        const lines = [];
        let total = 0;
        for (const variant of variants) {
            const { product } = variant;
            if (!variant.isActive || product.isArchived || product.availability === "UNAVAILABLE") {
                throw new RejectedQuote({ kind: "invalid", message: "یک یا چند قلم سبد خرید قابل سفارش نیست." });
            }
            const quantity = resolved.get(variant.id)!;
            const free = variant.stockCount - (held.get(variant.id) ?? 0);
            if (saleQuantityLimit(product.availability, free) < quantity) {
                const reserved = product.availability === "AVAILABLE" && variant.stockCount >= quantity;
                const message = reserved
                    ? `«${product.name}» برای این تعداد موقتاً رزرو شده است. اگر پرداخت تکمیل نشود، با پایان مهلت ۱۵ دقیقه‌ای رزرو آزاد می‌شود. کمی بعد دوباره تلاش کنید.`
                    : `موجودی «${product.name}» برای این تعداد کافی نیست. تعداد یا تنوع کالا را در سبد خرید بررسی کنید.`;
                throw new RejectedQuote({ kind: "invalid", message });
            }
            const price = discountedPrice(variant.price, variant.discountPercent, product.discountPercent);
            total += price * quantity;
            if (price <= 0 || !Number.isSafeInteger(total) || total > 2147483647) {
                throw new RejectedQuote({ kind: "invalid", message: "مبلغ سفارش نامعتبر است." });
            }
            lines.push({ variantId: variant.id, quantity, priceAtSale: price, originalPrice: variant.price,
                stockRequired: product.availability === "AVAILABLE" });
        }
        if (total < 100) throw new RejectedQuote({ kind: "invalid", message: "مبلغ سفارش از حداقل مبلغ درگاه کمتر است." });
        if (total !== expectedTotal) throw new RejectedQuote({ kind: "quote", total });
        await tx.order.create({
            data: {
                id, userId, totalAmount: total, orderNumber: "MATIN-" + randomUUID(),
                shippingAddress: `استان ${province}، شهر ${city}، ${address} - کد پستی: ${postalCode} - گیرنده: ${receiver} - تلفن گیرنده: ${phone}`,
                paymentGateway: "ZARINPAL", paymentSandbox: sandbox, checkoutFingerprint: fingerprint,
                paymentRequestedAt: pricedAt, paymentExpiresAt: new Date(+pricedAt + paymentLifetime),
                items: { createMany: { data: lines } },
            },
        });
        const addressFields = { userId, receiver, phone, province, city, fullAddress: address, postalCode: postalCode || "0000000000" };
        if (!await tx.address.findFirst({ where: addressFields, select: { id: true } })) {
            const isDefault = await tx.address.count({ where: { userId } }) === 0;
            await tx.address.create({ data: { ...addressFields, isDefault } });
        }
        return { kind: "create", id, amount: total, claim: pricedAt };
    }, { timeout: 10_000 }).catch((error) => {
        if (error instanceof RejectedQuote) return error.result;
        throw error;
    });
}
