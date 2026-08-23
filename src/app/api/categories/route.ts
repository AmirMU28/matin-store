import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// دریافت لیست دسته‌بندی‌ها
export async function GET() {
    try {
        const categories = await db.category.findMany({
            include: { _count: { select: { products: true } } }
        });
        return NextResponse.json(categories);
    } catch (error) {
        return NextResponse.json({ error: "خطا در دریافت دسته‌بندی‌ها" }, { status: 500 });
    }
}

// ساخت دسته‌بندی جدید
export async function POST(req: Request) {
    try {
        const body = await req.json();
        const category = await db.category.create({
            data: {
                name: body.name,
                slug: body.slug,
            },
        });
        return NextResponse.json(category);
    } catch (error: any) {
        return NextResponse.json({ error: "خطا در ساخت دسته‌بندی", details: error.message }, { status: 500 });
    }
}