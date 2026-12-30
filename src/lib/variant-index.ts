import type { ProductOptions } from "./catalog-card";
import { optionLabel, type Choice } from "./variant-pages";
import { discountedPrice } from "./product-pricing";

type Approval = {
    productId: string;
    variantId: string;
    sku: string;
    options: string;
    evidence: string;
    buyingGuide: string;
    reviewedImage: string;
    dimension: string;
};

// One representative per size. The evidence refers to size, not color.
const golbaft = "cmth73c5x002901mrwaj0vfrn";
const grey = "/uploads/1788217508628-892483678-1000139511.jpg";
const red = "/uploads/1788217503664-689970038-1000139510.jpg";
export const approvals: readonly Approval[] = [
    {
        productId: golbaft, variantId: "cmtk09gm7001r01pb1nt2r8fs", sku: "SKU-SJLRP",
        dimension: "تک نفره ۱۶۰×۲۲۰", options: "ابعاد: تک نفره ۱۶۰×۲۲۰، رنگ: طوسی روشن",
        reviewedImage: grey, evidence: "Google Trends IR 12m 2026-12-29 • پتو گلبافت یک نفره",
        buyingGuide: "پتو گلبافت یک‌نفره ۱۶۰×۲۲۰ روی تشک ۹۰×۲۰۰، در صورت قرار گرفتن وسط تخت، از هر طرف ۳۵ سانتی‌متر و در طول ۲۰ سانتی‌متر اضافه دارد. روی تخت با عرض ۱۲۰، سهم هر طرف به ۲۰ سانتی‌متر می‌رسد. برای انتخاب رنگ طوسی روشن، عکس مقایسهٔ رنگ‌های روشن و تیره را ببینید.",
    },
    {
        productId: golbaft, variantId: "cmtk3lk1k002c01pb1o8sz3y7", sku: "SKU-ZG1R7",
        dimension: "دو نفره ۲۲۰×۲۴۰", options: "ابعاد: دو نفره ۲۲۰×۲۴۰، رنگ: قرمز",
        reviewedImage: red, evidence: "Google Trends IR 12m + GSC Images 2026-12-29 • پتوی گلبافت دو نفره",
        buyingGuide: "پتو گلبافت دونفره ۲۲۰×۲۴۰ با قرار گرفتن ضلع ۲۲۰ روی عرض تشک ۱۶۰، از هر طرف ۳۰ سانتی‌متر و روی تشک ۱۸۰ از هر طرف ۲۰ سانتی‌متر اضافه دارد. برای دو نفر، هنگام مقایسهٔ اندازه‌ها فضای لازم برای پوشش بدن را هم در نظر بگیرید. رنگ قرمز در بالای عکس گروهی دیده می‌شود.",
    },
];

// Only reference pictures already present in the same gallery. Never infer by position.
const pictures: Record<string, Record<string, string>> = {
    [golbaft]: { "طوسی روشن": grey, "طوسی تیره": grey, "قرمز": red, "بنفش": red },
    cmy5t8amo006a01nywrawhf4u: {
        "فضانورد": "/uploads/99c04a7c-ccdf-4dc6-a834-fb917ae59f0a.webp",
        "رئال": "/uploads/be72b2dd-e262-46b7-8b4b-e43913e2af36.webp",
        "دسته گیم": "/uploads/1a8cdd17-ee90-4b62-9984-31a0ed1985dd.webp",
    },
    cmy5tw4ii006w01nypmoeafr8: {
        "کیتی": "/uploads/1f20dd55-a6b2-4c42-a709-7712c012d9af.webp",
        "پروانه": "/uploads/dccf7bd2-7c2a-4381-835e-0f86e5d540f1.webp",
        "اسب تک شاخ": "/uploads/f509039b-924f-4e4b-ad1b-f46bdf50f196.webp",
    },
    cmy62atnt009401nyedvhqrfl: {
        "آنا و السا": "/uploads/a16f910f-cf6e-43af-a848-22ea01935a4f.webp",
        "دخترصورتی": "/uploads/b41900b1-fb10-4336-b16a-3feedbfd5162.webp",
        "خرگوش کوچولو": "/uploads/0c9198c6-b9d8-4782-86c5-68b34ae1480c.webp",
    },
    cmy7lm2la00a101nybxlr1zw4: {
        "فراری": "/uploads/2d603b34-ce3d-4964-9bad-ac55870e058c.webp",
        "ماینکرافت": "/uploads/2decadb9-6ddd-4c94-9749-a24ddfe9fa7e.webp",
    },
};

function value(variant: Choice, name: string) {
    return variant.options.find(({ option }) => option.attribute.name === name)?.option.value.trim();
}

export function variantPhoto(product: ProductOptions, variant: Choice) {
    const key = value(variant, product.id === golbaft ? "رنگ" : "طرح");
    const url = key && pictures[product.id]?.[key];
    return product.images.find(image => image.url === url)?.url;
}

export function representative(product: ProductOptions, selected: Choice) {
    const dimension = value(selected, "ابعاد");
    if (!dimension) return;
    const entry = approvals.find(a => a.productId === product.id && a.dimension === dimension);
    if (!entry) return;
    const candidate = product.variants.find(v => v.id === entry.variantId);
    if (candidate && approvedVariant(product, candidate)) return candidate;
}

export function approvedVariant(product: ProductOptions, variant: Choice) {
    const entry = approvals.find(row => row.variantId === variant.id && row.productId === product.id);
    if (!entry || !variant.isActive || variant.price <= 0 || !variant.sku.trim() || entry.sku !== variant.sku ||
        !entry.evidence.trim() || !entry.buyingGuide.trim() || !variant.options.length ||
        discountedPrice(variant.price, variant.discountPercent, product.discountPercent) <= 0 ||
        value(variant, "ابعاد") !== entry.dimension || variantPhoto(product, variant) !== entry.reviewedImage) return;
    const label = optionLabel(variant);
    const active = product.variants.filter(row => row.isActive);
    if (active.length < 2 || label !== entry.options || active.some(row => row.id !== variant.id && optionLabel(row) === label)) return;
    return entry;
}
