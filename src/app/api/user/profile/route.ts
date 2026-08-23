import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function PATCH(req: Request) {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.id) {
            return NextResponse.json({ error: "برای ویرایش پروفایل ابتدا وارد سایت شوید." }, { status: 401 });
        }

        const body = await req.json();
        const { name } = body;

        // 🔥 فقط نام (و هر فیلد پایه‌ای دیگری که در جدول User مانده) را آپدیت می‌کنیم
        const updatedUser = await db.user.update({
            where: { id: session.user.id },
            data: {
                name
            },
        });

        return NextResponse.json({
            success: true,
            message: "پروفایل با موفقیت به‌روزرسانی شد.",
            user: { name: updatedUser.name }
        });

    } catch (error) {
        console.error("Profile Update Error:", error);
        return NextResponse.json({ error: "خطایی در ویرایش پروفایل رخ داد." }, { status: 500 });
    }
}