import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { zarinpal } from "@/lib/zarinpal";

export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.id) {
            return NextResponse.json({ error: "برای ثبت سفارش ابتدا وارد سایت شوید." }, { status: 401 });
        }

        const body = await req.json();
        // 🔥 گرفتن فیلدهای دقیق آدرس که از فرم فرستاده می‌شود
        const { items, shippingAddress, receiver, phone, province, city, address, postalCode } = body;

        if (!items || items.length === 0) {
            return NextResponse.json({ error: "سبد خرید شما خالی است." }, { status: 400 });
        }

        let calculatedTotalAmount = 0;
        const validatedItems = [];

        // بررسی موجودی و محاسبه دقیق قیمت
        for (const item of items) {
            // 🔥 اینجا : any را اضافه کردیم تا تایپ‌اسکریپت دیگر ارور ندهد
            let variant: any = await db.variant.findUnique({
                where: { id: item.id },
                include: { product: true }
            });

            // ۲. اگر پیدا نشد، یعنی کاربر محصول "ساده" خریده و item.id همان آیدی محصول است
            if (!variant) {
                const product = await db.product.findUnique({
                    where: { id: item.id }
                });

                if (!product) {
                    return NextResponse.json({ error: `محصول (تنوع: ${item.variantName}) یافت نشد.` }, { status: 400 });
                }

                // می‌گردیم ببینیم آیا قبلاً برای این محصول تنوع پیش‌فرض ساخته‌ایم؟
                let defaultVariant = await db.variant.findFirst({
                    where: { productId: product.id }
                });

                // اگر نداشت، همین الان یک تنوعِ مخفی برایش می‌سازیم
                if (!defaultVariant) {
                    defaultVariant = await db.variant.create({
                        data: {
                            productId: product.id,
                            sku: `DEFAULT-${product.id.substring(0, 6)}`,
                            price: product.basePrice,
                            stockCount: product.stock > 0 ? product.stock : 999, // جلوگیری از خطای موجودی
                        }
                    });
                }

                // اطلاعات محصول را به این تنوع متصل می‌کنیم تا کدهای پایین‌تر بشناسندش
                variant = { ...defaultVariant, product: product };
            }

            // ۳. بررسی موجودی و ادامه مسیر
            if (variant.stockCount < item.quantity) {
                return NextResponse.json({ error: `موجودی محصول "${variant.product.name}" کافی نیست.` }, { status: 400 });
            }

            const variantDiscount = variant.discountPercent || 0;
            const productDiscount = variant.product.discountPercent || 0;
            const appliedDiscount = variantDiscount > 0 ? variantDiscount : productDiscount;

            const originalPrice = variant.price;
            const finalPrice = appliedDiscount > 0
                ? originalPrice - Math.floor((originalPrice * appliedDiscount) / 100)
                : originalPrice;

            calculatedTotalAmount += (finalPrice * item.quantity);

            validatedItems.push({
                quantity: item.quantity,
                priceAtSale: finalPrice,
                originalPrice: originalPrice,
                variant: { connect: { id: variant.id } }
            });
        }

        // 🔥 سیستم هوشمند ثبت آدرس در جدول جدید Address
        // بررسی می‌کنیم آیا کاربری با این آدرس دقیق قبلاً ثبت شده یا نه
        const existingAddress = await db.address.findFirst({
            where: {
                userId: session.user.id,
                fullAddress: address,
                city: city
            }
        });

        // اگر آدرس جدید بود، آن را در دیتابیسِ آدرس‌ها ذخیره کن
        if (!existingAddress) {
            const userAddressCount = await db.address.count({ where: { userId: session.user.id } });

            await db.address.create({
                data: {
                    userId: session.user.id,
                    receiver: receiver || "کاربر",
                    phone: phone,
                    province: province,
                    city: city,
                    postalCode: postalCode || "0000000000",
                    fullAddress: address,
                    isDefault: userAddressCount === 0 // اگر اولین آدرسش بود، پیش‌فرض می‌شود
                }
            });
        }

        // درخواست توکن پرداخت از زرین‌پال
        const host = process.env.NEXTAUTH_URL || "http://localhost:3000";
        const callbackUrl = `${host}/payment/verify`;

        const paymentRes = await zarinpal.request({
            amount: calculatedTotalAmount,
            description: `سفارش از فروشگاه متین - ${items.length} قلم کالا`,
            callbackUrl,
            mobile: phone
        });

        if (!paymentRes.success || !paymentRes.authority) {
            return NextResponse.json({ error: "خطا در برقراری ارتباط با درگاه بانکی." }, { status: 500 });
        }

        // ساخت سفارش در دیتابیس
        const newOrder = await db.order.create({
            data: {
                userId: session.user.id,
                totalAmount: calculatedTotalAmount,
                status: "PENDING",
                shippingAddress: shippingAddress,
                orderNumber: `MATIN-${Math.floor(10000 + Math.random() * 90000)}`,
                authority: paymentRes.authority,
                paymentGateway: "ZARINPAL",
                items: {
                    create: validatedItems
                }
            }
        });

        return NextResponse.json({
            success: true,
            paymentUrl: paymentRes.paymentUrl
        });

    } catch (error) {
        console.error("Checkout Error:", error);
        return NextResponse.json({ error: "خطایی در ثبت سفارش رخ داد." }, { status: 500 });
    }
}