import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
    try {
        const authHeader = req.headers.get("authorization");
        const cronSecret = process.env.CRON_SECRET;

        if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
            return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });
        }

        // سفارشاتی که ۱۵ دقیقه از زمان ثبتشان گذشته
        const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);

        const expiredOrders = await db.order.findMany({
            where: {
                status: "PENDING",
                createdAt: { lt: fifteenMinutesAgo }
            }
        });

        if (expiredOrders.length === 0) {
            return NextResponse.json({ message: "هیچ سفارش معلق و منقضی شده‌ای یافت نشد." });
        }

        // فقط تغییر وضعیت به CANCELLED (بدون دستکاری موجودی انبار)
        await db.order.updateMany({
            where: {
                id: { in: expiredOrders.map(o => o.id) }
            },
            data: { status: "CANCELLED" }
        });

        return NextResponse.json({
            success: true,
            message: `${expiredOrders.length} سفارش لغو شد.`
        });

    } catch (error: any) {
        console.error("CRON_CANCEL_ORDERS_ERROR:", error);
        return NextResponse.json({ error: "خطای داخلی سرور" }, { status: 500 });
    }
}