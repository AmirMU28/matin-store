import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Calendar, Clock, User } from "lucide-react";
import ShareButton from "@/components/storefront/ShareButton";
import { Metadata } from "next"; // ایمپورت سئو

// دیتای تستی
const dummyArticles = [
    {

        slug: "guide-to-choose-bedspread",

        title: "راهنمای جامع انتخاب بهترین روتختی برای فصول مختلف سال",

        content: "انتخاب روتختی مناسب فقط به طرح و رنگ محدود نمی‌شود. در فصل تابستان استفاده از روتختی‌های نخی و پنبه‌ای با تراکم بافت مناسب باعث می‌شود جریان هوا به خوبی عبور کرده و از تعریق جلوگیری کند.\n\nدر مقابل، برای فصول سرد سال، روتختی‌هایی با الیاف میکروفایبر، مخمل یا پشم‌شیشه انتخاب‌های بهتری هستند چون گرمای بدن را حبس می‌کنند.\n\n**نکته مهم:** همیشه به ضدحساسیت بودن الیاف دقت کنید.",

        date: "۲۵ مرداد ۱۴۰۵",

        readTime: "۴ دقیقه مطالعه",

        category: "راهنمای خرید",

    },

    {

        slug: "medical-pillow-benefits",

        title: "چرا استفاده از بالش طبی برای سلامت ستون فقرات ضروری است؟",

        content: "بالش‌های معمولی به مرور زمان شکل خود را از دست می‌دهند و باعث می‌شوند سر شما نسبت به ستون فقرات در زاویه نامناسبی قرار بگیرد. این موضوع دلیل اصلی دردهای صبحگاهی گردن و کتف است.\n\nبالش‌های طبی (مخصوصاً از جنس مموری فوم) با حرارت بدن شما فرم می‌گیرند و دقیقاً گودی گردن را پر می‌کنند. این کار باعث می‌شود ستون فقرات در یک خط صاف قرار بگیرد و فشار از روی دیسک‌ها برداشته شود.",

        date: "۱۸ مرداد ۱۴۰۵",

        readTime: "۶ دقیقه مطالعه",

        category: "سلامت خواب",

    },

    {

        slug: "washing-and-care-tips",

        title: "ترفندهای ساده برای شستشو و نگهداری از روتختی و پتو",

        content: "برای افزایش طول عمر روتختی‌ها، هرگز آن‌ها را با آب داغ (بیشتر از ۳۰ درجه) نشویید. آب داغ باعث از بین رفتن بافت پارچه و کدر شدن رنگ‌ها می‌شود.\n\nهمچنین سعی کنید از مایع لباسشویی به جای پودر استفاده کنید، زیرا دانه‌های پودر ممکن است در الیاف پتو گیر کنند و باعث حساسیت پوستی شوند.\n\nخشک کردن در سایه بهترین روش برای حفظ کیفیت پارچه است.",

        date: "۱۰ مرداد ۱۴۰۵",

        readTime: "۵ دقیقه مطالعه",

        category: "آموزش و نگهداری",

    },

];


// 🔥 کش اتوماتیک
export const revalidate = 3600;

// 🔥 سئوی داینامیک برای هر مقاله
export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const resolvedParams = await params;
    const decodedSlug = decodeURIComponent(resolvedParams.slug);

    const dbArticle = await db.article.findUnique({ where: { slug: decodedSlug } });

    let seoTitle, seoDesc;

    if (dbArticle) {
        seoTitle = dbArticle.metaTitle || `${dbArticle.title} | مجله متین`;
        seoDesc = dbArticle.metaDesc || dbArticle.content.substring(0, 150) + "...";
    } else {
        const foundDummy = dummyArticles.find(a => a.slug === decodedSlug);
        if (!foundDummy) return { title: "مقاله یافت نشد" };
        seoTitle = `${foundDummy.title} | مجله متین`;
        seoDesc = foundDummy.content.substring(0, 150) + "...";
    }

    return {
        title: seoTitle,
        description: seoDesc,
        openGraph: {
            title: seoTitle,
            description: seoDesc,
            type: "article",
        },
    };
}

type Props = { params: Promise<{ slug: string }> };

export default async function ArticleDetailPage({ params }: Props) {
    const resolvedParams = await params;
    const decodedSlug = decodeURIComponent(resolvedParams.slug);

    let article = null;

    const dbArticle = await db.article.findUnique({ where: { slug: decodedSlug } });

    if (dbArticle) {
        const estimatedReadTime = Math.max(1, Math.ceil(dbArticle.content.length / 800));
        article = {
            title: dbArticle.title,
            content: dbArticle.content,
            date: new Date(dbArticle.createdAt).toLocaleDateString("fa-IR", { day: 'numeric', month: 'long', year: 'numeric' }),
            readTime: `${estimatedReadTime} دقیقه مطالعه`,
            category: "مقالات فروشگاه"
        };
    } else {
        const foundDummy = dummyArticles.find(a => a.slug === decodedSlug);
        if (foundDummy) article = foundDummy;
    }

    if (!article) notFound();

    return (
        <main className="min-h-screen bg-background pb-20">
            {/* بقیه کدهای UI تو (هدر گرافیکی و ... که بی‌نقص بود) دقیقاً همینجا قرار می‌گیرد */}
            {/* من برای کوتاه شدن پیام کدهای UI را کپی نکردم، همان کدهای خودت را نگه دار */}
        </main>
    );
}