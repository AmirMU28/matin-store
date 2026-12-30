import { sanitizeRichText } from "@/lib/rich-text";
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import ImageGallery from "@/components/storefront/ImageGallery";
import VariantSelector from "@/components/storefront/VariantSelector";
import { cache } from "react";
import Link from "next/link";
import { productOptions } from "@/lib/catalog-card";
import { storefrontStock } from "@/lib/storefront-stock";
import { discountedPrice } from "@/lib/product-pricing";
import { optionLabel, variantPath } from "@/lib/variant-pages";
import { approvedVariant, representative, variantPhoto } from "@/lib/variant-index";
import { productSchema } from "@/lib/variant-schema";
import { breadcrumbSchema, decodeRouteSlug, detailPath, pageMetadata, serializeJsonLd, siteUrl } from "@/lib/seo";
import ProductReviews from "@/components/storefront/ProductReviews";

type Props = {
    params: Promise<{ slug: string; variantId?: string }>;
};

export const dynamic = "force-dynamic";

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
    const product = await lookup(slug) ?? (decoded === slug ? null : await lookup(decoded));
    return product && storefrontStock(product);
});

async function resolvePage(params: Props["params"]) {
    const { slug, variantId } = await params;
    const product = await getProduct(slug);
    if (!product) notFound();
    const variants = product.variants.filter(v => v.isActive);
    const selected = variantId ? variants.find(v => v.id === variantId) : undefined;
    if (variantId !== undefined && !selected) notFound();
    const parent = detailPath("products", product.slug);
    const path = selected ? variantPath(product.slug, selected.id) : parent;
    const label = selected && (optionLabel(selected) || selected.sku);
    const title = label ? product.name.trim() + " — " + label : product.name;
    const approval = selected && approvedVariant(product, selected);
    const photo = selected && variantPhoto(product, selected);
    return { product, variants, selected, title, parent, path, approval, photo };
}

export async function generateMetadata({ params }: Props) {
    const { product, selected, title, parent, path, approval, photo } = await resolvePage(params);
    const target = selected && representative(product, selected);
    const description = approval?.buyingGuide || (selected ? `قیمت و وضعیت سفارش ${title}، کد ${selected.sku} در متین هوم.`
        : stripHtml(product.description || "").trim() || `جزئیات، قیمت و تنوع‌های ${product.name} در متین هوم.`);
    return {
        ...pageMetadata({ title: title + " | متین هوم", description: description.slice(0, 155), path, image: photo ?? product.images[0]?.url }),
        alternates: { canonical: siteUrl(target ? variantPath(product.slug, target.id) : parent) },
    };
}

export default async function ProductDetailPage({ params }: Props) {
    const { product, variants, selected, title, parent, path, approval, photo } = await resolvePage(params);
    const gallery = photo ? product.images.map(image => ({ ...image, isMain: image.url === photo })) : product.images;
    const categoryPath = detailPath("category", product.category.slug);
    const jsonLd = productSchema(product, selected, stripHtml(product.description || "").trim() || product.name);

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
                { title: product.name, path: parent },
                ...(selected ? [{ title, path }] : []),
            ])) }} />
            <Link href={categoryPath} className="mb-4 inline-block text-sm underline">{product.category.name}</Link>
            {selected && <Link prefetch={false} href={parent} className="ms-4 text-sm underline">همهٔ تنوع‌های {product.name}</Link>}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 [&>*]:min-w-0">
                <div className="space-y-4">
                    <ImageGallery key={photo ?? parent} images={gallery} productName={photo ? title : product.name} />
                </div>

                <div className="space-y-8">
                    <div>
                        <h1 className="text-3xl font-black text-foreground">{title}</h1>
                        {approval && <p className="mt-4 leading-relaxed">{approval.buyingGuide}</p>}
                        <div
                            className="text-sm text-foreground/60 mt-4 leading-relaxed whitespace-pre-wrap prose max-w-none"
                            dangerouslySetInnerHTML={{ __html: sanitizeRichText(product.description || "") }}
                        />
                    </div>

                    <div className="bg-card p-6 rounded-3xl border border-border/50 shadow-sm">
                        <VariantSelector detail variantId={selected?.id} product={product} />
                        {variants.length > 0 && (
                            <details className="mt-5 text-sm">
                                <summary className="cursor-pointer">مشاهدهٔ همهٔ کدهای کالا ({variants.length})</summary>
                                <ul className="mt-3 space-y-3">
                                    {variants.map(v => (
                                        <li key={v.id}>
                                            <a href={variantPath(product.slug, v.id)}
                                                aria-current={v.id === selected?.id ? "page" : undefined}
                                                className="block break-words underline underline-offset-4">
                                                {optionLabel(v)} <bdi>{v.sku}</bdi> — {discountedPrice(v.price, v.discountPercent, product.discountPercent).toLocaleString("fa-IR")} تومان
                                            </a>
                                        </li>
                                    ))}
                                </ul>
                            </details>
                        )}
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
