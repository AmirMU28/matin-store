import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET(req: Request) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user) return NextResponse.json({ isWished: false });

        const { searchParams } = new URL(req.url);
        const productId = searchParams.get("productId");

        if (!productId) return NextResponse.json({ isWished: false });

        // بررسی اینکه آیا این محصول در دیتابیس برای این کاربر ثبت شده یا نه
        const wishlistItem = await db.wishlist.findUnique({
            where: {
                userId_productId: {
                    userId: session.user.id,
                    productId: productId
                }
            }
        });

        return NextResponse.json({ isWished: !!wishlistItem });
    } catch (error) {
        return NextResponse.json({ isWished: false });
    }
}