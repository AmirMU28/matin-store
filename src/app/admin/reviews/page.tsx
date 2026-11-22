import { db } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Reply, ExternalLink, ShieldCheck, User, Star } from "lucide-react";
import Link from "next/link";
import AdminActionForm from "@/components/admin/AdminActionForm";

// ==========================================
// Server Actions (توابع اجرایی مستقیم روی دیتابیس)
// ==========================================
async function approveReview(id: string) {
    "use server";
    const session = await getServerSession(authOptions);
    if (session?.user?.role !== "ADMIN") return { text: "دسترسی غیرمجاز است.", error: true };
    await db.review.update({ where: { id }, data: { isApproved: true } });
    revalidatePath("/admin/reviews");
    revalidatePath("/products/[slug]", "page");
    return { text: "نظر تأیید شد." };
}

async function deleteReview(id: string) {
    "use server";
    const session = await getServerSession(authOptions);
    if (session?.user?.role !== "ADMIN") return { text: "دسترسی غیرمجاز است.", error: true };
    await db.review.delete({ where: { id } });
    revalidatePath("/admin/reviews");
    revalidatePath("/products/[slug]", "page");
    return { text: "نظر حذف شد." };
}

async function submitAdminReply(formData: FormData) {
    "use server";
    const parentId = formData.get("parentId") as string;
    const productId = formData.get("productId") as string;
    const comment = formData.get("comment") as string;

    const session = await getServerSession(authOptions);
    if (!session?.user || session.user.role !== "ADMIN" || !comment.trim()) return;

    // ۱. ثبت پاسخ ادمین
    await db.review.create({
        data: {
            productId,
            userId: session.user.id,
            comment,
            parentId,
            isApproved: true,
            rating: 5,
        }
    });

    // ۲. ترفند هوشمند: وقتی ادمین به یک نظرِ درانتظار پاسخ می‌دهد، آن نظر خودکار تایید می‌شود!
    await db.review.update({ where: { id: parentId }, data: { isApproved: true } });

    revalidatePath("/admin/reviews");
    revalidatePath("/products/[slug]", "page");
}

export default async function AdminReviewsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
    const session = await getServerSession(authOptions);
    if (!session?.user || session.user.role !== "ADMIN") {
        redirect("/");
    }

    const pendingOnly = (await searchParams).status === "pending";

    // واکشی تمام نظرات اصلی (بدون ریپلای‌ها) به همراه اطلاعات کاربر و محصول
    const reviews = await db.review.findMany({
        where: { parentId: null, isApproved: pendingOnly ? false : undefined },
        orderBy: [{ isApproved: "asc" }, { createdAt: "desc" }],
        include: {
            user: { select: { name: true, phoneNumber: true } },
            product: { select: { name: true, slug: true } },
            replies: {
                orderBy: { createdAt: "asc" },
                include: { user: { select: { name: true, role: true } } }
            }
        }
    });

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-border/50 pb-4">
                <div>
                    <h2 className="text-2xl font-black text-foreground">مدیریت نظرات</h2>
                    <p className="text-sm text-foreground/60 mt-1">تایید، حذف و پاسخ‌دهی به نظرات کاربران</p>
                </div>
            </div>

            <nav aria-label="فیلتر نظرات" className="flex flex-wrap gap-2 text-sm">
                <Link href="/admin/reviews?status=pending" aria-current={pendingOnly ? "true" : undefined} className="rounded-lg border border-border px-3 py-2">در انتظار بررسی</Link>
                <Link href="/admin/reviews" aria-current={!pendingOnly ? "true" : undefined} className="rounded-lg border border-border px-3 py-2">همه نظرات</Link>
            </nav>

            {reviews.length === 0 ? (
                <div className="bg-card p-10 rounded-3xl border border-border/50 text-center text-foreground/50">
                    {pendingOnly ? "نظری در صف بررسی نیست." : "هنوز هیچ نظری در فروشگاه ثبت نشده است."}
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-6">
                    {reviews.map((review) => {
                        // بایند کردن آیدی به توابع سرور اکشن
                        const approveAction = approveReview.bind(null, review.id);
                        const deleteAction = deleteReview.bind(null, review.id);

                        return (
                            <div key={review.id} className={`bg-card p-5 sm:p-6 rounded-3xl border shadow-sm transition-colors ${review.isApproved ? "border-border/50" : "border-yellow-500/50 bg-yellow-500/5"}`}>

                                {/* هدر کارت نظر */}
                                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-12 h-12 bg-secondary/10 rounded-full flex items-center justify-center shrink-0">
                                            <User className="w-6 h-6 text-foreground/50" />
                                        </div>
                                        <div>
                                            <div className="font-bold text-sm flex items-center gap-2">
                                                {review.user.name || "کاربر ناشناس"}
                                                {!review.isApproved && (
                                                    <span className="bg-yellow-500 text-white text-[10px] px-2 py-0.5 rounded-md">
                                                        در انتظار تایید
                                                    </span>
                                                )}
                                            </div>
                                            <div className="text-xs text-foreground/50 mt-1 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                                                <span>{review.user.phoneNumber}</span>
                                                <span className="hidden sm:inline">•</span>
                                                <span>{new Date(review.createdAt).toLocaleDateString("fa-IR")}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* اکشن بار (دکمه‌های تایید و حذف) */}
                                    <div className="flex items-center gap-2">
                                        {!review.isApproved && <AdminActionForm action={approveAction} label="تأیید نظر" announceSuccess>{null}</AdminActionForm>}
                                        <AdminActionForm action={deleteAction} label="حذف نظر" danger announceSuccess confirmation={`نظر «${review.user.name || "کاربر"}» دربارهٔ «${review.product.name}» حذف شود؟`}>{null}</AdminActionForm>
                                    </div>
                                </div>

                                {/* محصول مربوطه */}
                                <Link href={`/products/${review.product.slug}`} target="_blank" className="inline-flex items-center gap-1 text-xs font-bold text-primary bg-primary/10 px-3 py-1.5 rounded-lg mb-4 hover:opacity-80 transition-opacity">
                                    <ExternalLink className="w-3 h-3" />
                                    {review.product.name}
                                </Link>

                                {/* متن نظر اصلی */}
                                <p className="text-sm text-foreground/90 leading-loose whitespace-pre-wrap mb-4">
                                    {review.comment}
                                </p>

                                {/* نمایش ریپلای‌ها (در صورت وجود) */}
                                {review.replies.length > 0 && (
                                    <div className="mt-4 pt-4 border-t border-border/50 pl-4 border-l-2 border-primary/30 space-y-3">
                                        {review.replies.map((reply) => (
                                            <div key={reply.id} className="bg-secondary/5 p-3 rounded-2xl">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="font-bold text-xs">
                                                        {reply.user.role === "ADMIN" ? (
                                                            <span className="text-primary flex items-center gap-1"><ShieldCheck className="w-3 h-3" /> پاسخ مدیریت:</span>
                                                        ) : (
                                                            <span>{reply.user.name}:</span>
                                                        )}
                                                    </span>
                                                    <span className="text-[10px] text-foreground/50">{new Date(reply.createdAt).toLocaleDateString("fa-IR")}</span>
                                                </div>
                                                <p className="text-sm text-foreground/80 leading-relaxed">{reply.comment}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* 🔥 فرم پاسخ سریع ادمین (بدون نیاز به جاوااسکریپت با تگ details) */}
                                <details className="mt-4 group">
                                    <summary className="list-none cursor-pointer inline-flex items-center gap-1 text-xs font-bold text-foreground/60 hover:text-primary transition-colors">
                                        <Reply className="w-4 h-4" /> افزودن پاسخ مدیریت
                                    </summary>
                                    <form action={submitAdminReply} className="mt-3 flex flex-col sm:flex-row gap-2">
                                        <input type="hidden" name="parentId" value={review.id} />
                                        <input type="hidden" name="productId" value={review.productId} />
                                        <input
                                            name="comment"
                                            required
                                            placeholder="پاسخ خود را بنویسید (درجا تایید می‌شود)..."
                                            className="flex-1 bg-background border border-border/60 rounded-xl px-4 py-2 text-sm outline-none focus:border-primary transition-colors"
                                        />
                                        <button type="submit" className="bg-primary text-primary-foreground px-6 py-2 rounded-xl text-sm font-bold hover:opacity-90 transition-opacity">
                                            ارسال پاسخ
                                        </button>
                                    </form>
                                </details>

                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}