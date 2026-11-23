import type { Prisma } from "@prisma/client";

export const catalogCard = {
    id: true,
    name: true,
    slug: true,
    basePrice: true,
    discountPercent: true,
    images: { orderBy: [{ isMain: "desc" }, { id: "asc" }], take: 1, select: { url: true } },
} satisfies Prisma.ProductSelect;

export const productOptions = {
    ...catalogCard,
    stock: true,
    availability: true,
    category: { select: { name: true } },
    variants: {
        orderBy: { id: "asc" },
        select: {
            id: true, sku: true, isActive: true, price: true, discountPercent: true, stockCount: true,
            options: { select: { option: { select: { value: true, attribute: { select: { name: true } } } } } },
        },
    },
} satisfies Prisma.ProductSelect;

export type CatalogCardProduct = Prisma.ProductGetPayload<{ select: typeof catalogCard }>;
export type ProductOptions = Prisma.ProductGetPayload<{ select: typeof productOptions }>;

