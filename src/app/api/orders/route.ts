import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { db } from "@/lib/db";
import { z } from "zod";

// اسکیمای اعتبارسنجی اطلاعات دریافتی از فرم کلاینت
const orderSchema = z.object({
    totalAmount: z.number().min(1, "مبلغ سفارش نامعتبر است"),
    items: z.array(z.object({
        id: z.string(), // این آیدیِ محصول است که در Zustand ذخیره کرده‌ایم
        price: z.number(),
        quantity: z.number().min(1),
    })).min(1, "سبد خرید خالی است"),
    shippingInfo: z.object({
        name: z.string().min(2),
        phoneNumber: z.string().regex(/^09\d{9}$/),
        province: z.string().min(2),
        city: z.string().min(2),
        address: z.string().min(5),
        postalCode: z.string().regex(/^\d{10}$/).optional().or(z.literal("")),
    })
});

export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user) {
            return NextResponse.json({ error: "برای ثبت سفارش باید وارد حساب کاربری شوید" }, { status: 401 });
        }

        const body = await req.json();

        const validationResult = orderSchema.safeParse(body);
        if (!validationResult.success) {
            return NextResponse.json(
                { error: "اطلاعات ارسالی نامعتبر است یا فرم به درستی پر نشده است" },
                { status: 400 }
            );
        }

        const { totalAmount, items, shippingInfo } = validationResult.data;

        // فرمت کردن آدرس برای ذخیره در فیلد متنی shippingAddress دیتابیس
        const fullAddress = `گیرنده: ${shippingInfo.name} | موبایل: ${shippingInfo.phoneNumber} | استان: ${shippingInfo.province} | شهر: ${shippingInfo.city} | آدرس: ${shippingInfo.address} | کد پستی: ${shippingInfo.postalCode || 'ندارد'}`;

        // تولید یک شماره سفارش یکتا (مثلاً MAT-123456)
        const orderNumber = `MAT-${Math.floor(100000 + Math.random() * 900000)}`;

        /* 
           بخش حیاتی: به دلیل ساختار دیتابیس شما (نیاز به variantId)، ما باید 
           یک حلقه بزنیم و برای هر محصولی که کاربر خریده، اولین واریانتِ آن را پیدا کنیم.
           اگر واریانتی نداشت، باید یکی بسازیم تا OrderItem بتونه بهش وصل بشه.
        */
        const orderItemsForDb = [];
        for (const item of items) {
            // ۱. تلاش برای پیدا کردن واریانت مربوط به این محصول
            let variant = await db.variant.findFirst({
                where: { productId: item.id }
            });

            // ۲. اگر این محصول اصلاً واریانت نداشت (چون هنوز سیستم تنوع کالا رو نساختیم)، یک واریانت دیفالت میسازیم
            if (!variant) {
                variant = await db.variant.create({
                    data: {
                        productId: item.id,
                        sku: `SKU-${item.id.substring(0, 5)}-DEFAULT`,
                        price: item.price,
                        stockCount: 999, // فعلاً موجودی نامحدود تا سیستم انبار رو بسازیم
                    }
                });
            }

            // ۳. اضافه کردن به لیست آیتم‌های سفارش
            orderItemsForDb.push({
                variantId: variant.id,
                quantity: item.quantity,
                priceAtSale: item.price
            });
        }

        // ساخت سفارش و آیتم‌های آن به صورت همزمان (Transaction) در پریسما
        const newOrder = await db.order.create({
            data: {
                orderNumber: orderNumber,
                userId: session.user.id,
                totalAmount: totalAmount,
                shippingAddress: fullAddress,
                status: "PENDING", // وضعیت پیش‌فرض: در انتظار پرداخت
                items: {
                    create: orderItemsForDb
                }
            }
        });

        // =======================================================
        // اینجا دقیقاً جایی است که در آینده کد اتصال به درگاه پرداخت (زرین‌پال، زیبال و ...) قرار می‌گیرد.
        // بعد از ساخت سفارش بالا، ما شماره سفارش (newOrder.id) و مبلغ را به درگاه می‌دهیم و 
        // درگاه به ما یک لینک (paymentUrl) می‌دهد که آن را به کلاینت برمی‌گردانیم تا کاربر به صفحه بانک منتقل شود.
        // =======================================================

        return NextResponse.json(
            {
                message: "سفارش با موفقیت ثبت شد",
                orderId: newOrder.id,
                orderNumber: newOrder.orderNumber,
                // paymentUrl: "https://zarinpal.com/pg/StartPay/..." // در آینده این لینک واقعی می‌شود
            },
            { status: 200 }
        );

    } catch (error) {
        console.error("ORDER_CREATION_ERROR", error);
        return NextResponse.json(
            { error: "خطای سرور در ثبت سفارش. لطفاً مجدداً تلاش کنید." },
            { status: 500 }
        );
    }
}