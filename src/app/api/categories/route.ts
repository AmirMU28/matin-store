import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { z } from "zod";
import { catalogSlug } from "@/lib/catalog-validation";
import { db } from "@/lib/db";

const categorySchema = z.object({ name: z.string().trim().min(1).max(120), slug: catalogSlug });

// دریافت لیست دسته‌بندی‌ها
export async function GET() {
    try {
        const categories = await db.category.findMany({
            include: { _count: { select: { products: true } } }
        });
        return NextResponse.json(categories);
    } catch {
        return NextResponse.json({ error: "خطا در دریافت دسته‌بندی‌ها" }, { status: 500 });
    }
}

// ساخت دسته‌بندی جدید
export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);
        if (session?.user?.role !== "ADMIN") {
            return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });
        }

        const parsed = categorySchema.safeParse(await req.json().catch(() => null));
        if (!parsed.success) {
            return NextResponse.json({ error: "اطلاعات دسته‌بندی نامعتبر است." }, { status: 400 });
        }
        return NextResponse.json(await db.category.create({ data: parsed.data }));
    } catch {
        console.error("Category creation failed");
        return NextResponse.json({ error: "خطا در ساخت دسته‌بندی" }, { status: 500 });
    }
}
