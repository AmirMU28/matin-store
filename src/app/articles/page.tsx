import { db } from "@/lib/db";
import Link from "next/link";
import { BookOpen, Calendar, ArrowLeft, Clock } from "lucide-react";
import Image from "next/image";
import { notFound, permanentRedirect } from "next/navigation";
import { catalogPage, catalogPageSize, listingPath, type CatalogQuery } from "@/lib/catalog-pagination";
import { detailPath, imageUrl, pageMetadata } from "@/lib/seo";
import CatalogPagination from "@/components/storefront/CatalogPagination";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<CatalogQuery> };

export async function generateMetadata({ searchParams }: Props) {
    const page = catalogPage((await searchParams).page);
    return pageMetadata({
        title: `مجله سلامت و خواب${page > 1 ? `، صفحه ${page.toLocaleString("fa-IR")}` : ""} | متین هوم`,
        description: "نکات تخصصی، راهنمای خرید و مقالات آموزشی برای تجربه خوابی آرام‌تر.",
        path: listingPath("/articles", page),
    });
}

// تابع کمکی برای پاک کردن تگ‌های HTML از متن خلاصه
const stripHtml = (html: string) => html.replace(/<[^>]*>?/gm, "").replace(/&nbsp;/g, " ").trim();

export default async function ArticlesPage({ searchParams }: Props) {
    const query = await searchParams;
    const page = catalogPage(query.page);
    if (query.page !== undefined && (page === 1 || query.page !== String(page))) {
        permanentRedirect(listingPath("/articles", page));
    }
    const where = { isPublished: true, createdAt: { lte: new Date() } };
    const [count, dbArticlesRaw] = await Promise.all([
        db.article.count({ where }),
        db.article.findMany({
            where, orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            skip: (page - 1) * catalogPageSize, take: catalogPageSize,
            select: { id: true, title: true, slug: true, content: true, image: true, metaDesc: true, createdAt: true },
        }),
    ]);
    const pages = Math.ceil(count / catalogPageSize);
    if (page > 1 && page > pages) notFound();

    const articles = dbArticlesRaw.map((article) => {
        const cleanText = stripHtml(article.content);
        const estimatedReadTime = Math.max(1, Math.ceil(cleanText.length / 800));

        return {
            id: article.id,
            title: article.title,
            image: article.image ? imageUrl(article.image) : null,
            excerpt: article.metaDesc || (cleanText.length > 130 ? cleanText.substring(0, 130) + "..." : cleanText),
            date: new Date(article.createdAt).toLocaleDateString("fa-IR", { day: "numeric", month: "long", year: "numeric" }),
            readTime: `${estimatedReadTime} دقیقه مطالعه`,
            category: "مجله متین",
            slug: article.slug
        };
    });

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

            {/* وضعیت خالی بودن مقالات */}
            {articles.length === 0 ? (
                <div className="max-w-md mx-auto bg-card p-12 rounded-3xl border border-dashed border-border/70 text-center space-y-3 my-12">
                    <BookOpen className="w-12 h-12 text-primary/30 mx-auto" />
                    <h2 className="text-base font-bold text-foreground">هنوز مقاله‌ای منتشر نشده است</h2>
                    <p className="text-xs text-foreground/50 leading-relaxed">
                        به‌زودی جدیدترین مطالب آموزشی و راهنمای خرید در این بخش قرار می‌گیرد.
                    </p>
                </div>
            ) : (
                /* گرید مقالات */
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {articles.map((article) => (
                        <article
                            key={article.id}
                            className="bg-card rounded-3xl border border-border/50 shadow-sm overflow-hidden flex flex-col group hover:shadow-xl hover:border-primary/50 transition-all duration-300"
                        >
                            {/* تصویر جلد مقاله */}
                            <Link href={detailPath("articles", article.slug)} className="relative aspect-[16/9] w-full bg-secondary/5 overflow-hidden flex items-center justify-center">
                                {article.image ? (
                                    <Image src={article.image} alt={article.title} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 420px" unoptimized={!article.image.startsWith("/")} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                ) : (
                                    <>
                                        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-secondary/10 group-hover:scale-110 transition-transform duration-700" />
                                        <BookOpen className="w-10 h-10 text-primary/30 z-10" />
                                    </>
                                )}
                                <span className="absolute top-4 right-4 bg-card/90 backdrop-blur-sm text-secondary text-xs font-bold px-3 py-1 rounded-full shadow-sm z-20 border border-border/50">
                                    {article.category}
                                </span>
                            </Link>

                            {/* محتوای کارت مقاله */}
                            <div className="p-6 flex flex-col flex-1">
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

                                <Link href={detailPath("articles", article.slug)}>
                                    <h2 className="text-lg font-black text-foreground mb-3 group-hover:text-primary transition-colors leading-snug line-clamp-2">
                                        {article.title}
                                    </h2>
                                </Link>

                                <p className="text-sm text-foreground/70 leading-relaxed mb-6 line-clamp-3 flex-1">
                                    {article.excerpt}
                                </p>

                                <div className="mt-auto pt-4 border-t border-border/40 flex items-center justify-between">
                                    <Link
                                        href={detailPath("articles", article.slug)}
                                        className="text-sm font-bold text-primary hover:text-primary/80 flex items-center gap-1 transition-colors group/link"
                                    >
                                        مطالعه مقاله
                                        <ArrowLeft className="w-4 h-4 group-hover/link:-translate-x-1 transition-transform" />
                                    </Link>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            )}
            <CatalogPagination path="/articles" page={page} pages={pages} />
        </main>
    );
}