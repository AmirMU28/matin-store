import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// این API هر بار که صدا زده شود، سفارش‌های معلقِ قدیمی را لغو می‌کند
export async function GET() {
    try {
        // محاسبه زمان ۱۵ دقیقه پیش
        const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);

        // آپدیت تمام سفارش‌هایی که PENDING هستند و از عمرشان ۱۵ دقیقه گذشته
        const result = await db.order.updateMany({
            where: {
                status: "PENDING",
                createdAt: { lt: fifteenMinutesAgo }
            },
            data: { status: "CANCELLED" }
        });

        return NextResponse.json({
            success: true,
            message: `${result.count} سفارش منقضی و لغو شد.`
        });
    } catch (error) {
        console.error("Cron Error:", error);
        return NextResponse.json({ error: "خطا در لغو سفارشات" }, { status: 500 });
    }
}