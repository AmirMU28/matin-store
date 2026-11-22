import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { zarinpal, paymentUrl } from "@/lib/zarinpal";
import { saleQuantityLimit } from "@/lib/sale-quantity";
import { createHash, randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { z } from "zod";

const checkoutSchema = z.object({
    requestId: z.uuid(),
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

function previousCheckout(order: { status: string; authority: string | null; refId: string | null }) {
    if (order.status === "PENDING" && order.authority && !order.refId) {
        return NextResponse.json({ success: true, paymentUrl: paymentUrl(order.authority) });
    }
    return NextResponse.json({ error: "این درخواست قبلاً ثبت شده است. وضعیت سفارش را بررسی کنید." }, { status: 409 });
}

export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.id) {
            return NextResponse.json({ error: "برای ثبت سفارش ابتدا وارد سایت شوید." }, { status: 401 });
        }

        const parsed = checkoutSchema.safeParse(await req.json().catch(() => null));
        if (!parsed.success) {
            return NextResponse.json({ error: "اطلاعات سبد خرید یا نشانی نامعتبر است." }, { status: 400 });
        }
        const { requestId, items, receiver, phone, province, city, address, postalCode } = parsed.data;
        const orderId = createHash("sha256").update(JSON.stringify([session.user.id, requestId])).digest("hex");
        const previous = await db.order.findUnique({ where: { id: orderId } });
        if (previous) return previousCheckout(previous);

        const shippingAddress = `استان ${province}، شهر ${city}، ${address} - کد پستی: ${postalCode} - گیرنده: ${receiver} - تلفن گیرنده: ${phone}`;

        let calculatedTotalAmount = 0;
        const validatedItems = new Map<string, { quantity: number; priceAtSale: number; originalPrice: number; variant: { connect: { id: string } } }>();

        // بررسی موجودی و محاسبه دقیق قیمت
        for (const item of items) {
            let variant = await db.variant.findUnique({
                where: { id: item.id },
                include: { product: true }
            });

            // ۲. اگر پیدا نشد، یعنی کاربر محصول "ساده" خریده و item.id همان آیدی محصول است
            if (!variant) {
                const product = await db.product.findUnique({
                    where: { id: item.id, isArchived: false }
                });

                if (!product || product.availability === "UNAVAILABLE") {
                    return NextResponse.json({ error: "محصول یافت نشد." }, { status: 400 });
                }

                // می‌گردیم ببینیم آیا قبلاً برای این محصول تنوع پیش‌فرض ساخته‌ایم؟
                let defaultVariant = await db.variant.findFirst({
                    where: { productId: product.id },
                    orderBy: [{ isActive: "desc" }, { id: "asc" }],
                });

                // اگر نداشت، همین الان یک تنوعِ مخفی برایش می‌سازیم
                if (!defaultVariant) {
                    defaultVariant = await db.variant.upsert({
                        where: { sku: `DEFAULT-${product.id}` },
                        update: {},
                        create: {
                            productId: product.id,
                            sku: `DEFAULT-${product.id}`,
                            price: product.basePrice,
                            stockCount: product.stock > 0 ? product.stock : 999, // جلوگیری از خطای موجودی
                        }
                    });
                }

                // اطلاعات محصول را به این تنوع متصل می‌کنیم تا کدهای پایین‌تر بشناسندش
                variant = { ...defaultVariant, product: product };
            }

            if (!variant.isActive || variant.product.isArchived || variant.product.availability === "UNAVAILABLE") {
                return NextResponse.json({ error: "این محصول قابل سفارش نیست." }, { status: 400 });
            }

            const quantity = (validatedItems.get(variant.id)?.quantity ?? 0) + item.quantity;
            if (saleQuantityLimit(variant.product.availability, variant.stockCount) < quantity) {
                return NextResponse.json({ error: `موجودی محصول "${variant.product.name}" کافی نیست.` }, { status: 400 });
            }

            const variantDiscount = variant.discountPercent || 0;
            const productDiscount = variant.product.discountPercent || 0;
            const appliedDiscount = variantDiscount > 0 ? variantDiscount : productDiscount;

            const originalPrice = variant.price;
            const finalPrice = appliedDiscount > 0
                ? originalPrice - Math.floor((originalPrice * appliedDiscount) / 100)
                : originalPrice;

            calculatedTotalAmount += finalPrice * item.quantity;
            if (finalPrice <= 0 || !Number.isSafeInteger(calculatedTotalAmount) || calculatedTotalAmount > 2147483647) {
                return NextResponse.json({ error: "مبلغ سفارش نامعتبر است." }, { status: 400 });
            }

            validatedItems.set(variant.id, {
                quantity,
                priceAtSale: finalPrice,
                originalPrice: originalPrice,
                variant: { connect: { id: variant.id } }
            });
        }

        // درخواست توکن پرداخت از زرین‌پال
        try {
            await db.$transaction(async (tx) => {
                await tx.order.create({
                    data: {
                        id: orderId,
                        userId: session.user.id,
                        totalAmount: calculatedTotalAmount,
                        shippingAddress,
                        orderNumber: `MATIN-${randomUUID()}`,
                        paymentGateway: "ZARINPAL",
                        items: { create: [...validatedItems.values()] },
                    },
                });
                // 🔥 سیستم هوشمند ثبت آدرس در جدول جدید Address
                // بررسی می‌کنیم آیا کاربری با این آدرس دقیق قبلاً ثبت شده یا نه
                const existingAddress = await tx.address.findFirst({
                    where: {
                        userId: session.user.id,
                        fullAddress: address,
                        city: city
                    }
                });

                // اگر آدرس جدید بود، آن را در دیتابیسِ آدرس‌ها ذخیره کن
                if (!existingAddress) {
                    const userAddressCount = await tx.address.count({ where: { userId: session.user.id } });

                    await tx.address.create({
                        data: {
                            userId: session.user.id,
                            receiver,
                            phone: phone,
                            province: province,
                            city: city,
                            postalCode: postalCode || "0000000000",
                            fullAddress: address,
                            isDefault: userAddressCount === 0 // اگر اولین آدرسش بود، پیش‌فرض می‌شود
                        }
                    });
                }

            });
        } catch (error) {
            if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
            const existing = await db.order.findUnique({ where: { id: orderId } });
            if (!existing) throw error;
            return previousCheckout(existing);
        }

        const host = process.env.NEXTAUTH_URL || "http://localhost:3000";
        const payment = await zarinpal.request({
            amount: calculatedTotalAmount,
            description: `سفارش از فروشگاه متین - ${validatedItems.size} قلم کالا`,
            callbackUrl: new URL("/payment/verify", host).href,
            mobile: phone,
        });
        if (!payment.success || !payment.authority) {
            return NextResponse.json({ error: "ارتباط با درگاه ناموفق بود. وضعیت سفارش را بررسی کنید." }, { status: 502 });
        }

        await db.order.update({ where: { id: orderId }, data: { authority: payment.authority } });
        return NextResponse.json({ success: true, paymentUrl: paymentUrl(payment.authority) });
    } catch {
        console.error("Checkout failed");
        return NextResponse.json({ error: "خطایی در ثبت سفارش رخ داد." }, { status: 500 });
    }
}
