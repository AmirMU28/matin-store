import { sanitizeRichText } from "@/lib/rich-text";
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Calendar, Clock, User, BookOpen } from "lucide-react";
import ShareButton from "@/components/storefront/ShareButton";
import { cache } from "react";
import Image from "next/image";
import { breadcrumbSchema, decodeRouteSlug, detailPath, fallbackImage, imageUrl, pageMetadata, serializeJsonLd, siteName, siteUrl } from "@/lib/seo";

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

// تابع کمکی برای پاک کردن تگ‌های HTML جهت استفاده در سئو و محاسبه زمان مطالعه
const stripHtml = (html: string) => html.replace(/<[^>]*>?/gm, "").replace(/&nbsp;/g, " ").trim();

const getArticle = cache(async (slug: string) => {
    const decoded = decodeRouteSlug(slug);
    const published = { isPublished: true, createdAt: { lte: new Date() } };
    const lookup = (key: string) => db.article.findUnique({ where: { slug: key, ...published } });
    return await lookup(slug) ?? (decoded === slug ? null : lookup(decoded));
});

export async function generateMetadata({ params }: Props) {
    const article = await getArticle((await params).slug);
    if (!article) notFound();
    return pageMetadata({
        title: article.metaTitle || `${article.title} | مجله متین هوم`,
        description: article.metaDesc || stripHtml(article.content).slice(0, 155),
        path: detailPath("articles", article.slug),
        image: article.image,
        article: { publishedTime: article.createdAt.toISOString(), modifiedTime: article.updatedAt.toISOString() },
    });
}

export default async function ArticleDetailPage({ params }: Props) {
    const dbArticle = await getArticle((await params).slug);
    if (!dbArticle) notFound();
    const path = detailPath("articles", dbArticle.slug);
    const cover = dbArticle.image ? imageUrl(dbArticle.image) : null;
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
        ...(cover ? { image: [siteUrl(cover)] } : {}),
        mainEntityOfPage: siteUrl(path),
        "datePublished": dbArticle.createdAt.toISOString(),
        "dateModified": dbArticle.updatedAt.toISOString(),
        "author": {
            "@type": "Organization",
            "name": "تحریریه کالای خواب متین",
            "url": siteUrl("/")
        },
        "publisher": {
            "@type": "Organization",
            "name": siteName,
            "logo": {
                "@type": "ImageObject",
                "url": siteUrl(fallbackImage)
            }
        },
        "description": dbArticle.metaDesc || cleanText.substring(0, 155)
    };

    return (
        <main className="min-h-screen bg-background pb-20">
            {/* تزریق اسکیمای سئو */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
            />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema([
                { title: "مجله متین هوم", path: "/articles" }, { title: dbArticle.title, path },
            ])) }} />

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
                {cover && (
                    <div className="relative mb-8 rounded-3xl overflow-hidden border border-border/50 shadow-lg bg-card aspect-[16/9]">
                        <Image src={cover} alt={dbArticle.title} fill quality={70}
                            sizes="(max-width: 639px) calc(100vw - 32px), (max-width: 895px) calc(100vw - 48px), 848px"
                            loading="eager" fetchPriority="high" unoptimized={!cover.startsWith("/")} className="object-cover" />
                    </div>
                )}

                {/* کادر متن مقاله */}
                <article className="bg-card p-6 sm:p-8 md:p-10 rounded-3xl border border-border/50 shadow-sm">
                    <div
                        className="prose prose-sm sm:prose-base max-w-none text-foreground/85 leading-loose prose-headings:font-black prose-headings:text-foreground prose-a:text-primary prose-img:rounded-2xl"
                        dangerouslySetInnerHTML={{ __html: sanitizeRichText(dbArticle.content) }}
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
