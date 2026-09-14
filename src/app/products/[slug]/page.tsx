import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import ImageGallery from "@/components/storefront/ImageGallery";
import VariantSelector from "@/components/storefront/VariantSelector";
import { Metadata } from "next";
import ProductReviews from "@/components/storefront/ProductReviews";

type Props = {
    params: Promise<{ slug: string }>;
};

export const revalidate = 3600;

// تابع کمکی برای پاک کردن تگ‌های HTML از توضیحات
const stripHtml = (html: string) => html.replace(/<[^>]*>?/gm, '');

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const resolvedParams = await params;
    const decodedSlug = decodeURIComponent(resolvedParams.slug);

    const product = await db.product.findUnique({
        where: { slug: decodedSlug, isArchived: false },
        include: { images: true }
    });

    if (!product) return { title: "محصول یافت نشد" };

    const mainImage = product.images?.[0]?.url || "/images/matin-logo.png";

    // ۱. پاکسازی HTML از متن برای سئوی تمیز
    const cleanDescription = product.description ? stripHtml(product.description) : "";

    const seoTitle = `${product.name} | فروشگاه متین`;
    const seoDesc = cleanDescription
        ? cleanDescription.substring(0, 150) + "..."
        : `خرید ${product.name} با بهترین قیمت و کیفیت از فروشگاه متین`;

    return {
        title: seoTitle,
        description: seoDesc,
        // ۲. تگ Canonical برای جلوگیری از محتوای تکراری
        alternates: {
            canonical: `https://kalayekhabmatin1.ir/products/${product.slug}`,
        },
        openGraph: {
            title: seoTitle,
            description: seoDesc,
            url: `https://kalayekhabmatin1.ir/products/${product.slug}`,
            siteName: 'کالای خواب متین',
            images: [
                {
                    url: mainImage,
                    width: 800,
                    height: 600,
                    alt: product.name,
                }
            ],
            locale: 'fa_IR',
            type: 'website',
        },
    };
}

export default async function ProductDetailPage({ params }: Props) {
    const resolvedParams = await params;
    const decodedSlug = decodeURIComponent(resolvedParams.slug);

    const product = await db.product.findUnique({
        where: { slug: decodedSlug, isArchived: false },
        include: {
            images: true,
            variants: {
                include: {
                    options: {
                        include: {
                            option: {
                                include: { attribute: true }
                            }
                        }
                    }
                }
            }
        }
    });

    if (!product) {
        notFound();
    }

    // ۳. جادوی JSON-LD (Schema Markup) برای ریچ اسنیپتِ گوگل
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": product.name,
        "image": product.images.map(img => img.url), // 🌟 عالی: ارسال تمام عکس‌ها
        "description": product.description ? stripHtml(product.description) : `خرید ${product.name}`,
        "sku": product.variants?.[0]?.sku || product.id, // 🌟 عالی: گوگل عاشق SKU است
        "offers": {
            "@type": "Offer",
            "url": `https://kalayekhabmatin1.ir/products/${product.slug}`,
            "priceCurrency": "IRR", // ⚠️ اصلاح حیاتی: ربات گوگل فقط ریال (IRR) را می‌فهمد
            "price": product.basePrice * 10, // ⚠️ اصلاح حیاتی: چون واحد IRR شد، قیمت پایه تومانت باید ضربدر 10 شود
            "availability": product.stock > 0
                ? "https://schema.org/InStock"
                : "https://schema.org/OutOfStock", // 🌟 بررسی موجودی به این شکل منطقی‌تر است
            "seller": {
                "@type": "Organization",
                "name": "کالای خواب متین"
            }
        }
    };

    return (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">

            {/* تزریق کدهای مخفی JSON-LD به هدرِ این صفحه */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                <div className="space-y-4">
                    <ImageGallery images={product.images} productName={product.name} />
                </div>

                <div className="space-y-8">
                    <div>
                        <h1 className="text-3xl font-black text-foreground">{product.name}</h1>
                        <div
                            className="text-sm text-foreground/60 mt-4 leading-relaxed whitespace-pre-wrap prose max-w-none"
                            dangerouslySetInnerHTML={{ __html: product.description || "" }}
                        />
                    </div>

                    <div className="bg-card p-6 rounded-3xl border border-border/50 shadow-sm">
                        <VariantSelector product={product} />
                    </div>

                    <div className="border-t border-border/50 pt-6">
                        <h3 className="font-bold text-sm mb-3">تضمین‌های خرید:</h3>
                        <ul className="space-y-2 text-xs text-foreground/70">
                            <li>✔️ ضمانت اصالت کالا</li>
                            <li>✔️ امکان بازگشت وجه تا ۷ روز</li>
                            <li>✔️ ارسال سریع به سراسر کشور</li>
                        </ul>
                    </div>
                </div>
            </div>
            {/* سکشن نظرات و پرسش و پاسخ */}
            <div className="mt-16 md:mt-24">
                <div className="flex items-center gap-4 mb-8 border-b border-border/50 pb-4">
                    <h2 className="text-2xl font-black text-foreground">نظرات کاربران</h2>
                    <span className="bg-primary/10 text-primary text-xs font-bold px-3 py-1 rounded-full">
                        پرسش و پاسخ
                    </span>
                </div>
                {/* این کامپوننت را در مرحله بعد با هم می‌سازیم */}
                <ProductReviews productId={product.id} />
            </div>
        </div> // این دیو اصلی صفحه است که قبلا داشتی

    );
}