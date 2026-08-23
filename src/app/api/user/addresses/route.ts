import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const body = await req.json();
        const { receiver, phone, province, city, postalCode, fullAddress, isDefault } = body;

        // اگر قرار است پیش‌فرض شود، بقیه آدرس‌های این کاربر را از حالت پیش‌فرض درمی‌آوریم
        if (isDefault) {
            await db.address.updateMany({
                where: { userId: session.user.id },
                data: { isDefault: false }
            });
        }

        const newAddress = await db.address.create({
            data: {
                userId: session.user.id,
                receiver, phone, province, city, postalCode, fullAddress,
                // اگر کاربر آدرس دیگری ندارد، این آدرس اجباراً پیش‌فرض می‌شود
                isDefault: isDefault || (await db.address.count({ where: { userId: session.user.id } })) === 0
            }
        });

        return NextResponse.json({ success: true, address: newAddress });
    } catch (error) {
        return NextResponse.json({ error: "خطا در ثبت آدرس" }, { status: 500 });
    }
}