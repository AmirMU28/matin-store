import { db } from "@/lib/db";
import { revalidatePath, updateTag } from "next/cache";
import { homeMagazineTag } from "@/lib/storefront-cache-tags";
import Link from "next/link";
import { FileText, Plus, Trash2, Edit, CheckCircle, XCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import RichTextEditor from "@/components/admin/RichTextEditor";
import ArticleImageUploader from "@/components/admin/ArticleImageUploader";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export default async function AdminArticlesPage() {
    const articles = await db.article.findMany({
        orderBy: { createdAt: "desc" }
    });

    const now = new Date();

    async function createArticle(formData: FormData) {
        "use server";
        // 🔥 لایه امنیتی ادمین
        const session = await getServerSession(authOptions);
        if (!session?.user || session.user.role !== "ADMIN") {
            throw new Error("دسترسی غیرمجاز!");
        }

        const title = (formData.get("title") as string)?.trim();
        const content = formData.get("content") as string;
        const image = (formData.get("image") as string) || null;
        const isPublished = formData.get("isPublished") === "on";

        // ساخت اسلاگ استاندارد (حذف علائم نگارشی مشکل‌ساز در URL)
        const cleanSlugBase = title
            .replace(/[^\u0600-\u06FFa-zA-Z0-9\s-]/g, "")
            .replace(/\s+/g, "-")
            .toLowerCase();
        const slug = `${cleanSlugBase}-${Math.floor(1000 + Math.random() * 9000)}`;

        await db.article.create({
            data: {
                title,
                slug,
                content: content || "محتوای مقاله در اینجا قرار می‌گیرد...",
                image,
                isPublished
            }
        });

        updateTag(homeMagazineTag);
        revalidatePath("/admin/articles");
        revalidatePath("/articles");
    }

    async function deleteArticle(formData: FormData) {
        "use server";
        // 🔥 لایه امنیتی ادمین
        const session = await getServerSession(authOptions);
        if (!session?.user || session.user.role !== "ADMIN") {
            throw new Error("دسترسی غیرمجاز!");
        }

        const id = formData.get("id") as string;
        await db.article.delete({ where: { id } });
        updateTag(homeMagazineTag);

        revalidatePath("/admin/articles");
        revalidatePath("/articles");
    }

    return (
        <div className="space-y-8 max-w-5xl mx-auto px-4 sm:px-6 py-6">
            <div>
                <h1 className="text-2xl font-black text-foreground">مدیریت مقالات و وبلاگ</h1>
                <p className="text-xs text-foreground/50 mt-1">انتشار محتوا، سئو و زمان‌بندی مقالات برای جذب ترافیک</p>
            </div>

            {/* فرم سریع افزودن مقاله */}
            <form action={createArticle} className="bg-card p-6 rounded-3xl border border-border/50 shadow-sm space-y-5">
                <h2 className="font-bold text-sm text-foreground">ایجاد مقاله جدید</h2>
                <div className="grid grid-cols-1 gap-5">
                    <Input name="title" placeholder="عنوان مقاله (مثلاً: ۵ نکته برای انتخاب روتختی)" required className="h-12 bg-background" />

                    {/* آپلودر تصویر جلد */}
                    <ArticleImageUploader />

                    <RichTextEditor name="content" defaultValue="" />

                    <div className="flex items-center gap-2">
                        <input type="checkbox" name="isPublished" id="newPub" className="accent-primary w-4 h-4 cursor-pointer" />
                        <label htmlFor="newPub" className="text-xs font-bold text-foreground/70 cursor-pointer">انتشار مستقیم (تیک را بردارید تا پیش‌نویس شود)</label>
                    </div>
                </div>
                <div className="flex justify-end">
                    <Button type="submit" className="h-11 px-6 rounded-2xl text-xs font-bold">
                        <Plus className="w-4 h-4 ml-1" /> ساخت و ذخیره
                    </Button>
                </div>
            </form>

            {/* لیست مقالات */}
            <div className="space-y-4">
                {articles.map((article) => {
                    const isFuture = new Date(article.createdAt) > now;
                    return (
                        <div key={article.id} className="bg-card p-5 rounded-3xl border border-border/50 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                                {/* پیش‌نمایش کوچک عکس جلد در لیست ادمین */}
                                <div className="w-16 h-16 rounded-2xl bg-secondary/10 overflow-hidden shrink-0 border border-border/50 flex items-center justify-center">
                                    {article.image ? (
                                        <img src={article.image} alt={article.title} className="w-full h-full object-cover" />
                                    ) : (
                                        <FileText className="w-6 h-6 text-primary/40" />
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h3 className="font-black text-sm text-foreground">{article.title}</h3>

                                        {!article.isPublished ? (
                                            <span className="bg-yellow-500/10 text-yellow-600 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                                                <XCircle className="w-3 h-3" /> پیش‌نویس
                                            </span>
                                        ) : isFuture ? (
                                            <span className="bg-blue-500/10 text-blue-600 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                                                <Clock className="w-3 h-3" /> زمان‌بندی شده برای آینده
                                            </span>
                                        ) : (
                                            <span className="bg-green-500/10 text-green-600 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                                                <CheckCircle className="w-3 h-3" /> منتشر شده
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-[10px] text-foreground/50 flex gap-4">
                                        <span>تاریخ/اولویت: {new Date(article.createdAt).toLocaleString("fa-IR", { timeZone: "Asia/Tehran" })}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 justify-end">
                                <Link href={`/admin/articles/${article.id}/edit`}>
                                    <Button variant="outline" size="sm" className="rounded-xl h-10 px-4 text-xs font-bold">
                                        <Edit className="w-4 h-4 ml-1 text-secondary" /> مدیریت کامل
                                    </Button>
                                </Link>
                                <form action={deleteArticle}>
                                    <input type="hidden" name="id" value={article.id} />
                                    <Button variant="ghost" size="sm" type="submit" className="text-destructive hover:bg-destructive/10 rounded-xl h-10 px-3">
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                </form>
                            </div>
                        </div>
                    );
                })}

                {articles.length === 0 && (
                    <div className="bg-card p-12 rounded-3xl border border-dashed border-border/80 text-center space-y-3">
                        <FileText className="w-12 h-12 text-foreground/20 mx-auto" />
                        <p className="text-sm font-bold text-foreground/60">هنوز هیچ مقاله‌ای نوشته نشده است.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
