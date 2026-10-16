import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Calendar, Clock, User, BookOpen } from "lucide-react";
import ShareButton from "@/components/storefront/ShareButton";
import { Metadata } from "next";

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

// تابع کمکی برای پاک کردن تگ‌های HTML جهت استفاده در سئو و محاسبه زمان مطالعه
const stripHtml = (html: string) => html.replace(/<[^>]*>?/gm, "").replace(/&nbsp;/g, " ").trim();

// 🔥 سئوی داینامیک برای هر مقاله
export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const resolvedParams = await params;
    const decodedSlug = decodeURIComponent(resolvedParams.slug);

    const dbArticle = await db.article.findUnique({
        where: { slug: decodedSlug }
    });

    if (!dbArticle || !dbArticle.isPublished) {
        return { title: "مقاله یافت نشد | کالای خواب متین" };
    }

    const cleanContent = stripHtml(dbArticle.content);
    const seoTitle = dbArticle.metaTitle || `${dbArticle.title} | مجله متین`;
    const seoDesc = dbArticle.metaDesc || cleanContent.substring(0, 155) + "...";
    const ogImage = dbArticle.image || "/images/matin-logo.png";

    return {
        title: seoTitle,
        description: seoDesc,
        alternates: {
            canonical: `https://matinhomee.ir/articles/${dbArticle.slug}`,
        },
        openGraph: {
            title: seoTitle,
            description: seoDesc,
            url: `https://matinhomee.ir/articles/${dbArticle.slug}`,
            siteName: "کالای خواب متین",
            type: "article",
            publishedTime: dbArticle.createdAt.toISOString(),
            modifiedTime: dbArticle.updatedAt.toISOString(),
            locale: "fa_IR",
            images: [
                {
                    url: ogImage,
                    width: 1200,
                    height: 630,
                    alt: dbArticle.title,
                },
            ],
        },
    };
}

export default async function ArticleDetailPage({ params }: Props) {
    const resolvedParams = await params;
    const decodedSlug = decodeURIComponent(resolvedParams.slug);

    const dbArticle = await db.article.findUnique({
        where: { slug: decodedSlug }
    });

    // اگر مقاله وجود نداشت یا هنوز منتشر نشده بود، صفحه ۴۰۴ نشان بده
    if (!dbArticle || !dbArticle.isPublished || new Date(dbArticle.createdAt) > new Date()) {
        notFound();
    }

    const cleanText = stripHtml(dbArticle.content);
    const estimatedReadTime = Math.max(1, Math.ceil(cleanText.length / 800));
    const formattedDate = new Date(dbArticle.createdAt).toLocaleDateString("fa-IR", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });

    // 🔥 اسکیمای JSON-LD مقاله برای ریچ اسنیپت گوگل
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        "headline": dbArticle.title,
        "image": dbArticle.image ? [`https://matinhomee.ir${dbArticle.image}`] : [],
        "datePublished": dbArticle.createdAt.toISOString(),
        "dateModified": dbArticle.updatedAt.toISOString(),
        "author": {
            "@type": "Organization",
            "name": "تحریریه کالای خواب متین",
            "url": "https://matinhomee.ir"
        },
        "publisher": {
            "@type": "Organization",
            "name": "کالای خواب متین",
            "logo": {
                "@type": "ImageObject",
                "url": "https://matinhomee.ir/images/matin-logo.png"
            }
        },
        "description": dbArticle.metaDesc || cleanText.substring(0, 155)
    };

    return (
        <main className="min-h-screen bg-background pb-20">
            {/* تزریق اسکیمای سئو */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            {/* بخش هدر گرافیکی مقاله */}
            <div className="bg-secondary/5 border-b border-border/50 pt-8 pb-12 md:py-14">
                <div className="max-w-4xl mx-auto px-4 sm:px-6">
                    {/* دکمه بازگشت */}
                    <Link
                        href="/articles"
                        className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-foreground/60 hover:text-primary transition-colors mb-6"
                    >
                        <ArrowRight className="w-4 h-4" />
                        بازگشت به لیست مقالات
                    </Link>

                    {/* بج دسته‌بندی و متادیتا */}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-foreground/60 mb-4">
                        <span className="bg-primary/10 text-primary font-bold px-3 py-1 rounded-full flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5" />
                            مجله آموزشی متین
                        </span>
                        <span className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" />
                            {formattedDate}
                        </span>
                        <span className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" />
                            {estimatedReadTime} دقیقه مطالعه
                        </span>
                        <span className="flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5" />
                            تحریریه متین
                        </span>
                    </div>

                    {/* عنوان اصلی مقاله */}
                    <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-foreground leading-snug md:leading-relaxed">
                        {dbArticle.title}
                    </h1>
                </div>
            </div>

            {/* بدنه مقاله و تصویر جلد */}
            <div className="max-w-4xl mx-auto px-4 sm:px-6 -mt-6 md:-mt-8">
                {/* نمایش تصویر جلد در صورت وجود */}
                {dbArticle.image && (
                    <div className="mb-8 rounded-3xl overflow-hidden border border-border/50 shadow-lg bg-card aspect-[16/9]">
                        <img
                            src={dbArticle.image}
                            alt={dbArticle.title}
                            className="w-full h-full object-cover"
                        />
                    </div>
                )}

                {/* کادر متن مقاله */}
                <article className="bg-card p-6 sm:p-8 md:p-10 rounded-3xl border border-border/50 shadow-sm">
                    <div
                        className="prose prose-sm sm:prose-base max-w-none text-foreground/85 leading-loose prose-headings:font-black prose-headings:text-foreground prose-a:text-primary prose-img:rounded-2xl"
                        dangerouslySetInnerHTML={{ __html: dbArticle.content }}
                    />

                    {/* فوتر مقاله و اشتراک‌گذاری */}
                    <div className="mt-10 pt-6 border-t border-border/50 flex flex-col sm:flex-row items-center justify-between gap-4">
                        <span className="text-xs font-bold text-foreground/60">
                            آیا این مطلب برایتان مفید بود؟ با دوستان خود به اشتراک بگذارید:
                        </span>
                        <ShareButton title={dbArticle.title} text={dbArticle.metaDesc || dbArticle.content.slice(0, 120)} />
                    </div>
                </article>
            </div>
        </main>
    );
}