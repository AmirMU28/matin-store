import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

// گرفتن اطلاعات یک آدرس برای نمایش در فرم ویرایش
export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const { id } = await context.params;
        const address = await db.address.findUnique({ where: { id, userId: session.user.id } });

        if (!address) return NextResponse.json({ error: "آدرس یافت نشد" }, { status: 404 });
        return NextResponse.json({ success: true, address });
    } catch (error) {
        return NextResponse.json({ error: "خطای سرور" }, { status: 500 });
    }
}

// ویرایش آدرس
export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const { id } = await context.params;
        const body = await req.json();

        if (body.isDefault) {
            await db.address.updateMany({
                where: { userId: session.user.id },
                data: { isDefault: false }
            });
        }

        const updatedAddress = await db.address.update({
            where: { id, userId: session.user.id },
            data: { ...body }
        });

        return NextResponse.json({ success: true, address: updatedAddress });
    } catch (error) {
        return NextResponse.json({ error: "خطا در ویرایش آدرس" }, { status: 500 });
    }
}

// حذف آدرس
export async function DELETE(req: Request, context: { params: Promise<{ id: string }> }) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const { id } = await context.params;

        await db.address.delete({
            where: { id, userId: session.user.id }
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        return NextResponse.json({ error: "خطا در حذف آدرس" }, { status: 500 });
    }
}