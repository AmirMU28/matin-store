import { sanitizeRichText } from "@/lib/rich-text";
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import ImageGallery from "@/components/storefront/ImageGallery";
import VariantSelector from "@/components/storefront/VariantSelector";
import { cache } from "react";
import Link from "next/link";
import { productOptions } from "@/lib/catalog-card";
import { defaultProductVariant, discountedPrice } from "@/lib/product-pricing";
import { saleQuantityLimit } from "@/lib/sale-quantity";
import { breadcrumbSchema, decodeRouteSlug, detailPath, imageUrl, pageMetadata, serializeJsonLd, siteName, siteUrl } from "@/lib/seo";
import ProductReviews from "@/components/storefront/ProductReviews";

type Props = {
    params: Promise<{ slug: string }>;
};

export const revalidate = 3600;

// تابع کمکی برای پاک کردن تگ‌های HTML از توضیحات
const stripHtml = (html: string) => html.replace(/<[^>]*>?/gm, '');

const getProduct = cache(async (slug: string) => {
    const decoded = decodeRouteSlug(slug);
    const select = {
        ...productOptions,
        description: true,
        category: { select: { name: true, slug: true } },
        images: { orderBy: [{ isMain: "desc" as const }, { id: "asc" as const }], select: { id: true, url: true, isMain: true } },
    };
    const lookup = (key: string) => db.product.findUnique({ where: { slug: key, isArchived: false }, select });
    return await lookup(slug) ?? (decoded === slug ? null : lookup(decoded));
});

export async function generateMetadata({ params }: Props) {
    const product = await getProduct((await params).slug);
    if (!product) notFound();
    return pageMetadata({
        title: `${product.name} | متین هوم`,
        description: stripHtml(product.description || "").trim().slice(0, 155) || `جزئیات، قیمت و تنوع‌های ${product.name} در متین هوم.`,
        path: detailPath("products", product.slug),
        image: product.images[0]?.url,
    });
}

export default async function ProductDetailPage({ params }: Props) {
    const product = await getProduct((await params).slug);
    if (!product) notFound();

    const path = detailPath("products", product.slug);
    const categoryPath = detailPath("category", product.category.slug);
    const variants = product.variants.filter(({ isActive }) => isActive);
    const selected = defaultProductVariant(variants);
    const price = discountedPrice(selected?.price ?? product.basePrice, selected?.discountPercent ?? 0, product.discountPercent);
    const stock = saleQuantityLimit(product.availability, selected?.stockCount ?? product.stock);
    const showsOffer = product.availability !== "UNAVAILABLE" && (product.variants.length === 0 || variants.length > 0) && price > 0;
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        image: (product.images.length ? product.images.map(({ url }) => url) : [null]).map((url) => siteUrl(imageUrl(url))),
        description: stripHtml(product.description || "").trim() || product.name,
        ...(selected ? { sku: selected.sku } : {}),
        ...(showsOffer ? { offers: {
            "@type": "Offer",
            url: siteUrl(path),
            priceCurrency: "IRR",
            price: price * 10,
            availability: product.availability === "SOURCED" ? "https://schema.org/BackOrder" : stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            seller: { "@type": "Organization", name: siteName },
        } } : {}),
    };

    return (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">

            {/* تزریق کدهای مخفی JSON-LD به هدرِ این صفحه */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
            />

            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema([
                { title: "دسته‌بندی‌ها", path: "/categories" },
                { title: product.category.name, path: categoryPath },
                { title: product.name, path },
            ])) }} />
            <Link href={categoryPath} className="mb-4 inline-block text-sm underline">{product.category.name}</Link>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                <div className="space-y-4">
                    <ImageGallery images={product.images} productName={product.name} />
                </div>

                <div className="space-y-8">
                    <div>
                        <h1 className="text-3xl font-black text-foreground">{product.name}</h1>
                        <div
                            className="text-sm text-foreground/60 mt-4 leading-relaxed whitespace-pre-wrap prose max-w-none"
                            dangerouslySetInnerHTML={{ __html: sanitizeRichText(product.description || "") }}
                        />
                    </div>

                    <div className="bg-card p-6 rounded-3xl border border-border/50 shadow-sm">
                        <VariantSelector key={product.id} product={product} />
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
