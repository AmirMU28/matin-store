import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user) {
            return NextResponse.json({ error: "لطفاً ابتدا وارد حساب کاربری شوید" }, { status: 401 });
        }

        const body = await req.json();
        const { productId } = body;
        const userId = session.user.id;

        // بررسی اینکه آیا این محصول قبلاً در علاقه‌مندی‌های این کاربر بوده یا نه
        const existing = await db.wishlist.findUnique({
            where: {
                userId_productId: { userId, productId }
            }
        });

        if (existing) {
            // اگر بود -> حذفش کن
            await db.wishlist.delete({ where: { id: existing.id } });
            return NextResponse.json({ status: "removed" });
        } else {
            // اگر نبود -> اضافه‌اش کن
            await db.wishlist.create({ data: { userId, productId } });
            return NextResponse.json({ status: "added" });
        }

    } catch (error) {
        console.error("WISHLIST_ERROR:", error);
        return NextResponse.json({ error: "خطای سرور در پردازش علاقه‌مندی‌ها" }, { status: 500 });
    }
}