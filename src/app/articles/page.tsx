export const dynamic = 'force-dynamic';
import { db } from "@/lib/db";
import Link from "next/link";
import { BookOpen, Calendar, ArrowLeft, Clock } from "lucide-react";


export const revalidate = 3600;

export const metadata = {
    title: "مجله سلامت و خواب | فروشگاه متین",
    description: "نکات تخصصی، راهنمای خرید و مقالات آموزشی برای تجربه خوابی آرام‌تر و باکیفیت‌تر.",
};

// دیتای تستی مقالات (برای پر نگه داشتن سایت در روزهای اول)
const dummyArticles = [
    {
        id: "dummy-1",
        title: "راهنمای جامع انتخاب بهترین روتختی برای فصول مختلف سال",
        excerpt: "چگونه با توجه به جنس الیاف، پارچه و شرایط آب‌وهوایی، مناسب‌ترین روتختی را برای خواب راحت انتخاب کنیم؟",
        date: "۲۵ مرداد ۱۴۰۵",
        readTime: "۴ دقیقه مطالعه",
        category: "راهنمای خرید",
        slug: "guide-to-choose-bedspread"
    },
    {
        id: "dummy-2",
        title: "چرا استفاده از بالش طبی برای سلامت ستون فقرات ضروری است؟",
        excerpt: "بررسی تاثیرات مموری فوم و ارگونومی استاندارد بالش بر روی کیفیت خواب و کاهش دردهای گردن و شانه.",
        date: "۱۸ مرداد ۱۴۰۵",
        readTime: "۶ دقیقه مطالعه",
        category: "سلامت خواب",
        slug: "medical-pillow-benefits"
    },
    {
        id: "dummy-3",
        title: "ترفندهای ساده برای شستشو و نگهداری از روتختی و پتو",
        excerpt: "با رعایت این نکات ساده در هنگام شستشو در ماشین لباسشویی، طول عمر و لطافت پارچه کالای خواب خود را چند برابر کنید.",
        date: "۱۰ مرداد ۱۴۰۵",
        readTime: "۵ دقیقه مطالعه",
        category: "آموزش و نگهداری",
        slug: "washing-and-care-tips"
    },
];

export default async function ArticlesPage() {
    // خواندن مقالات واقعی از دیتابیس (فقط مقالاتی که منتشر شده‌اند و زمانشان رسیده است)
    const dbArticlesRaw = await db.article.findMany({
        where: {
            isPublished: true,
            createdAt: { lte: new Date() }
        },
        orderBy: { createdAt: "desc" }
    });

    // تبدیل ساختار مقالات دیتابیس به ساختار کارت‌های UI
    const dbArticles = dbArticlesRaw.map((article) => {
        // محاسبه تقریبی زمان مطالعه (فرض: هر ۸۰۰ کاراکتر = ۱ دقیقه)
        const estimatedReadTime = Math.max(1, Math.ceil(article.content.length / 800));

        return {
            id: article.id,
            title: article.title,
            // اولویت با توضیحات سئو است، اگر نبود ۱۲۰ کاراکتر اول متن را برمی‌دارد
            excerpt: article.metaDesc || article.content.substring(0, 120) + "...",
            date: new Date(article.createdAt).toLocaleDateString("fa-IR", { day: 'numeric', month: 'long', year: 'numeric' }),
            readTime: `${estimatedReadTime} دقیقه مطالعه`,
            category: "مقاله فروشگاه",
            slug: article.slug
        };
    });

    // ترکیب مقالات واقعی (در ابتدا) با مقالات تستی (در انتها)
    const allArticles = [...dbArticles, ...dummyArticles];

    return (
        <main className="container mx-auto px-4 py-8 md:py-12 min-h-screen max-w-7xl">

            {/* هدر صفحه مقالات */}
            <div className="flex flex-col items-center text-center space-y-3 mb-12">
                <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center text-primary mb-1">
                    <BookOpen className="w-7 h-7" />
                </div>
                <h1 className="text-3xl md:text-4xl font-black text-foreground">مجله سلامت و خواب متین</h1>
                <p className="text-sm md:text-base text-foreground/60 max-w-xl leading-relaxed">
                    نکات تخصصی، راهنمای خرید و مقالات آموزشی برای تجربه خوابی آرام‌تر و باکیفیت‌تر.
                </p>
            </div>

            {/* گرید مقالات */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {allArticles.map((article) => (
                    <div key={article.id} className="bg-card rounded-3xl border border-border/50 shadow-sm overflow-hidden flex flex-col group hover:shadow-xl hover:border-primary/50 transition-transform duration-300">

                        {/* تصویر مقاله */}
                        <div className="relative aspect-[16/9] w-full bg-secondary/5 overflow-hidden flex items-center justify-center">
                            {/* یک بک‌گراند گرافیکی ملایم به جای عکس خالی */}
                            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-secondary/10 group-hover:scale-110 transition-transform duration-700" />
                            <BookOpen className="w-10 h-10 text-primary/30 z-10" />
                            <span className="absolute top-4 right-4 bg-card/90 backdrop-blur-sm text-secondary text-xs font-bold px-3 py-1 rounded-full shadow-sm z-20 border border-border/50">
                                {article.category}
                            </span>
                        </div>

                        {/* محتوای مقاله */}
                        <div className="p-6 flex flex-col flex-1">

                            {/* اطلاعات زمان */}
                            <div className="flex items-center gap-4 text-xs text-foreground/50 mb-4">
                                <span className="flex items-center gap-1.5">
                                    <Calendar className="w-3.5 h-3.5" />
                                    {article.date}
                                </span>
                                <span className="flex items-center gap-1.5">
                                    <Clock className="w-3.5 h-3.5" />
                                    {article.readTime}
                                </span>
                            </div>

                            <Link href={`/articles/${article.slug}`}>
                                <h2 className="text-lg font-black text-foreground mb-3 group-hover:text-primary transition-colors leading-snug line-clamp-2">
                                    {article.title}
                                </h2>
                            </Link>

                            <p className="text-sm text-foreground/70 leading-relaxed mb-6 line-clamp-3 flex-1">
                                {article.excerpt}
                            </p>

                            {/* دکمه ادامه مطلب */}
                            <div className="mt-auto pt-4 border-t border-border/40 flex items-center justify-between">
                                <Link href={`/articles/${article.slug}`} className="text-sm font-bold text-primary hover:text-primary/80 flex items-center gap-1 transition-colors group/link">
                                    مطالعه مقاله
                                    <ArrowLeft className="w-4 h-4 group-hover/link:-translate-x-1 transition-transform" />
                                </Link>
                            </div>

                        </div>

                    </div>
                ))}
            </div>

        </main>
    );
}