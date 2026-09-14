import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

// ==========================================
// 1. GET: واکشی نظرات و ریپلای‌های تایید شده
// ==========================================
export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("productId");

    if (!productId) {
        return NextResponse.json({ error: "آیدی محصول الزامی است" }, { status: 400 });
    }

    try {
        const reviews = await db.review.findMany({
            where: {
                productId,
                isApproved: true,
                parentId: null, // 🔥 فقط نظرات اصلی (پدر) را می‌گیریم
            },
            orderBy: { createdAt: "desc" },
            include: {
                // 🔥 لایه امنیتی: فقط نام و رول کاربر را می‌گیریم تا دیتای حساس لو نرود
                user: { select: { name: true, role: true } },
                // 🔥 موتور ریپلای: تمام پاسخ‌های تایید شده برای این نظر را همزمان واکشی می‌کنیم
                replies: {
                    where: { isApproved: true },
                    orderBy: { createdAt: "asc" }, // پاسخ‌ها از قدیمی به جدید مرتب می‌شوند
                    include: {
                        user: { select: { name: true, role: true } },
                    },
                },
            },
        });

        return NextResponse.json(reviews);
    } catch (error) {
        console.error("[REVIEWS_GET]", error);
        return NextResponse.json({ error: "خطای سرور در دریافت نظرات" }, { status: 500 });
    }
}

// ==========================================
// 2. POST: ثبت نظر جدید یا ریپلای
// ==========================================
export async function POST(request: Request) {
    try {
        // 🔥 لایه امنیتی ۱: بررسی اینکه آیا کاربر اصلاً لاگین کرده است؟
        const session = await getServerSession(authOptions);

        if (!session?.user) {
            return NextResponse.json({ error: "برای ثبت نظر باید وارد حساب کاربری شوید" }, { status: 401 });
        }

        const body = await request.json();
        const { productId, comment, rating, parentId } = body;

        // 🔥 لایه امنیتی ۲: اعتبارسنجی ورودی‌ها
        if (!productId || !comment || comment.trim().length < 3) {
            return NextResponse.json({ error: "متن نظر کوتاه یا نامعتبر است" }, { status: 400 });
        }

        // بررسی اینکه آیا کاربر ادمین است یا خیر
        const isAdmin = session.user.role === "ADMIN";

        const newReview = await db.review.create({
            data: {
                productId,
                userId: session.user.id,
                comment: comment.trim(),
                rating: parentId ? 5 : (rating || 5), // ریپلای‌ها ستاره نمی‌خواهند
                parentId: parentId || null,
                // 🔥 جادوی ادمین: اگر ادمین پاسخ دهد، درجا تایید می‌شود
                isApproved: isAdmin,
            }
        });

        return NextResponse.json({
            success: true,
            message: isAdmin
                ? "پاسخ شما بلافاصله ثبت شد."
                : "نظر شما با موفقیت ثبت شد و پس از تایید مدیریت نمایش داده می‌شود.",
            review: newReview
        });

    } catch (error) {
        console.error("[REVIEWS_POST]", error);
        return NextResponse.json({ error: "خطای سرور در ثبت نظر" }, { status: 500 });
    }
}