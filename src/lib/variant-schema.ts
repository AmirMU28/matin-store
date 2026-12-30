import type { ProductOptions } from "./catalog-card";
import { discountedPrice } from "./product-pricing";
import { saleQuantityLimit } from "./sale-quantity";
import { detailPath, imageUrl, siteName, siteUrl } from "./seo";
import { attributes, optionLabel, variantPath, type Choice } from "./variant-pages";
import { approvedVariant, variantPhoto } from "./variant-index";

const properties = new Map([
    ["سایز", "size"], ["اندازه", "size"], ["ابعاد", "size"], ["رنگ", "color"],
    ["طرح", "pattern"], ["جنس", "material"], ["جنس پارچه", "material"],
]);

export function productSchema(product: ProductOptions, selected: Choice | undefined, description: string) {
    const active = product.variants.filter(v => v.isActive);
    const images = product.images.filter(({ url }) => url && imageUrl(url) === url).map(({ url }) => siteUrl(url));
    const common = {
        name: product.name, description,
        ...(images.length ? { image: images } : {}),
    };
    function offer(url: string, variant?: Choice) {
        const price = discountedPrice(variant?.price ?? product.basePrice, variant?.discountPercent ?? 0, product.discountPercent);
        if (price <= 0 || (!variant && product.variants.length)) return {};
        const stock = saleQuantityLimit(product.availability, variant?.stockCount ?? product.stock);
        const status = product.availability === "UNAVAILABLE" || stock <= 0 ? "OutOfStock"
            : product.availability === "SOURCED" ? "BackOrder" : "InStock";
        return { offers: {
            "@type": "Offer", url, priceCurrency: "IRR", price: price * 10,
            availability: "https://schema.org/" + status,
            seller: { "@type": "Organization", name: siteName },
        } };
    }
    const context = { "@context": "https://schema.org" };
    if (!active.length) {
        const url = siteUrl(detailPath("products", product.slug));
        return { ...context, "@type": "Product", ...common, url, ...offer(url) };
    }
    const axes = new Map<string, Set<string>>();
    const hasVariant = active.map(variant => {
        const url = siteUrl(variantPath(product.slug, variant.id));
        const values: Record<string, string> = {};
        const extra = [];
        for (const [name, value] of attributes(variant)) {
            const property = properties.get(name);
            if (property) {
                values[property] = value;
                if (!axes.has(property)) axes.set(property, new Set());
                axes.get(property)!.add(value);
            } else {
                extra.push({ "@type": "PropertyValue", name, value });
            }
        }
        if (selected && selected.id !== variant.id) return { "@type": "Product", url };
        const approval = approvedVariant(product, variant);
        const photo = variantPhoto(product, variant);
        return {
            "@type": "Product", url, sku: variant.sku,
            ...(photo ? { image: siteUrl(photo) } : {}),
            ...(approval ? { description: approval.buyingGuide } : {}),
            name: product.name + " — " + (optionLabel(variant) || variant.sku),
            ...values, ...(extra.length ? { additionalProperty: extra } : {}),
            ...offer(url, variant),
        };
    });
    const variesBy = [...axes].filter(([, values]) => values.size > 1).map(([key]) => "https://schema.org/" + key);
    return { ...context, "@type": "ProductGroup", productGroupID: product.id,
        ...common, ...(variesBy.length ? { variesBy } : {}), hasVariant };
}
