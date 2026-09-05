import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FileText, ArrowRight, Save, CalendarClock, Link as LinkIcon } from "lucide-react";
import Link from "next/link";
import RichTextEditor from "@/components/admin/RichTextEditor";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

type Props = { params: Promise<{ id: string }> };

export default async function EditArticlePage({ params }: Props) {
    const resolvedParams = await params;

    const article = await db.article.findUnique({
        where: { id: resolvedParams.id }
    });

    if (!article) redirect("/admin/articles");

    async function updateArticle(formData: FormData) {
        "use server";
        // 🔥 لایه امنیتی نفوذناپذیر (همین ۴ خط)
        const session = await getServerSession(authOptions);
        if (!session?.user || session.user.role !== "ADMIN") {
            throw new Error("دسترسی غیرمجاز! شما ادمین نیستید.");
        }
        const title = formData.get("title") as string;
        const content = formData.get("content") as string;
        const metaTitle = formData.get("metaTitle") as string;
        const metaDesc = formData.get("metaDesc") as string;
        const isPublished = formData.get("isPublished") === "on";
        const publishDate = formData.get("publishDate") as string;

        // تبدیل تاریخِ ورودی به آبجکت Date برای زمان‌بندی و اولویت‌بندی
        const parsedDate = publishDate ? new Date(publishDate) : new Date();

        await db.article.update({
            where: { id: resolvedParams.id },
            data: {
                title,
                content,
                metaTitle,
                metaDesc,
                isPublished,
                createdAt: parsedDate // آپدیت زمان برای زمان‌بندی و تغییر ترتیب نمایش
            }
        });

        revalidatePath("/admin/articles");
        redirect("/admin/articles");
    }

    // فرمت کردن تاریخ برای Input نوع datetime-local (نیاز به فرمت YYYY-MM-DDThh:mm دارد)
    // برای جلوگیری از ارور تایم‌زون، ایزواسترینگ را دستکاری می‌کنیم
    const localDateStr = new Date(new Date(article.createdAt).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);

    return (
        <div className="max-w-4xl mx-auto space-y-8 px-4 sm:px-6 py-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-black text-foreground">ویرایش پیشرفته مقاله</h1>
                </div>
                <Link href="/admin/articles">
                    <Button variant="outline" size="sm" className="rounded-xl gap-2">
                        <ArrowRight className="w-4 h-4" /> بازگشت
                    </Button>
                </Link>
            </div>

            <form action={updateArticle} className="bg-card p-6 md:p-8 rounded-3xl border border-border/50 shadow-sm space-y-6">

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* ستون اصلی: محتوا */}
                    <div className="md:col-span-2 space-y-6">
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-foreground/70 flex items-center gap-2">
                                <FileText className="w-4 h-4 text-primary" /> عنوان مقاله
                            </label>
                            <Input name="title" defaultValue={article.title} required className="h-12 bg-background font-bold text-lg" />
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-bold text-foreground/70">متن مقاله (Markdown یا HTML مجاز است)</label>
                            <RichTextEditor
                                name="content"
                                defaultValue={article.content || ""}
                            />
                            <p className="text-[10px] text-foreground/50">برای افزودن تصویر در متن، آدرس تصویر را به این شکل قرار دهید: <code className="bg-secondary/10 px-1 py-0.5 rounded text-secondary">&lt;img src="/images/your-image.jpg" /&gt;</code></p>
                        </div>
                    </div>

                    {/* ستون کناری: سئو و زمان‌بندی */}
                    <div className="space-y-6">
                        <div className="bg-background p-5 rounded-2xl border border-border/50 space-y-4">
                            <h3 className="font-bold text-sm border-b border-border/50 pb-2">تنظیمات انتشار</h3>

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-foreground/70 flex items-center gap-2">
                                    <CalendarClock className="w-4 h-4 text-primary" /> زمان و اولویت انتشار
                                </label>
                                <Input
                                    type="datetime-local"
                                    name="publishDate"
                                    defaultValue={localDateStr}
                                    className="h-11 bg-card dir-ltr text-right text-xs"
                                />
                                <p className="text-[10px] text-foreground/50 leading-tight">تاریخ در آینده = زمان‌بندی.<br />تاریخ جدیدتر = اولویت بالاتر در لیست.</p>
                            </div>

                            <label className="flex items-center gap-3 pt-2 cursor-pointer group">
                                <input
                                    type="checkbox"
                                    name="isPublished"
                                    defaultChecked={article.isPublished}
                                    className="w-5 h-5 accent-primary cursor-pointer"
                                />
                                <span className="text-xs font-bold text-foreground group-hover:text-primary transition-colors">
                                    انتشار عمومی (در غیر این صورت پیش‌نویس)
                                </span>
                            </label>
                        </div>

                        <div className="bg-background p-5 rounded-2xl border border-border/50 space-y-4">
                            <h3 className="font-bold text-sm border-b border-border/50 pb-2">سئو (SEO Meta)</h3>

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-foreground/70">عنوان گوگل (Meta Title)</label>
                                <Input name="metaTitle" defaultValue={article.metaTitle || ""} placeholder="نهایتا ۶۰ کاراکتر" className="h-10 bg-card text-xs" />
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-foreground/70">توضیحات گوگل (Meta Desc)</label>
                                <textarea
                                    name="metaDesc"
                                    rows={4}
                                    defaultValue={article.metaDesc || ""}
                                    placeholder="خلاصه جذاب نهایتا ۱۶۰ کاراکتر"
                                    className="w-full rounded-xl bg-card border border-border/50 p-3 text-xs outline-none focus:border-primary resize-none"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="pt-6 border-t border-border/50 flex justify-end">
                    <Button type="submit" className="h-12 px-10 rounded-2xl font-bold text-sm shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-transform gap-2">
                        <Save className="w-4 h-4" /> ذخیره و بروزرسانی
                    </Button>
                </div>
            </form>
        </div>
    );
}