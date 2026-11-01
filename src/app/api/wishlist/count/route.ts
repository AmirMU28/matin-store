import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET() {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user) {
            return NextResponse.json({ count: 0 });
        }

        const count = await db.wishlist.count({
            where: {
                userId: session.user.id
            }
        });

        return NextResponse.json({ count });
    } catch (error) {
        console.error("WISHLIST_COUNT_ERROR:", error);
        return NextResponse.json({ count: 0 });
    }
}