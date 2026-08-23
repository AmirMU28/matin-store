import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { zarinpal } from "@/lib/zarinpal";

export async function POST(req: Request) {
    try {
        const { authority, status } = await req.json();

        if (!authority) {
            return NextResponse.json({ error: "اطلاعات پرداخت ناقص است." }, { status: 400 });
        }

        // ۱. پیدا کردن سفارش در دیتابیس با استفاده از Authority
        const order = await db.order.findUnique({
            where: { authority },
            include: { items: true } // آیتم‌ها را می‌گیریم تا موجودی را کم کنیم
        });

        if (!order) {
            return NextResponse.json({ error: "سفارشی با این شناسه یافت نشد." }, { status: 404 });
        }

        // اگر از قبل تایید شده بود
        if (order.status === "PAID") {
            return NextResponse.json({ success: true, refId: order.refId, message: "این پرداخت قبلاً تایید شده است." });
        }

        // ۲. کاربر از پرداخت انصراف داده است
        if (status !== "OK") {
            await db.order.update({
                where: { id: order.id },
                data: { status: "CANCELLED" }
            });
            return NextResponse.json({ error: "پرداخت توسط کاربر لغو شد." }, { status: 400 });
        }

        // ۳. درخواست تایید (Verify) از زرین‌پال
        const verifyRes = await zarinpal.verify({
            amount: order.totalAmount,
            authority: order.authority!
        });

        if (!verifyRes.success) {
            return NextResponse.json({ error: "پرداخت مورد تایید بانک قرار نگرفت." }, { status: 400 });
        }

        // ۴. پرداخت موفق! آپدیت سفارش و کسر موجودی انبار
        await db.$transaction(async (tx) => {
            // الف: تغییر وضعیت سفارش به پرداخت شده
            await tx.order.update({
                where: { id: order.id },
                data: {
                    status: "PAID",
                    refId: String(verifyRes.refId)
                }
            });

            // ب: کم کردن موجودی هر محصول از انبار
            for (const item of order.items) {
                await tx.variant.update({
                    where: { id: item.variantId },
                    data: { stockCount: { decrement: item.quantity } }
                });
            }
        });

        return NextResponse.json({
            success: true,
            refId: verifyRes.refId,
            orderNumber: order.orderNumber
        });

    } catch (error) {
        console.error("Verify Payment Error:", error);
        return NextResponse.json({ error: "خطای سرور در تایید پرداخت." }, { status: 500 });
    }
}