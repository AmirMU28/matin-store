import type { Prisma } from "@prisma/client";

export const catalogCard = {
    id: true,
    name: true,
    slug: true,
    stock: true,
    basePrice: true,
    discountPercent: true,
    availability: true,
    category: { select: { name: true } },
    images: { orderBy: [{ isMain: "desc" }, { id: "asc" }], take: 1, select: { url: true } },
    variants: {
        orderBy: { id: "asc" },
        select: {
            id: true, sku: true, isActive: true, price: true, discountPercent: true, stockCount: true,
            options: { select: { option: { select: { value: true, attribute: { select: { name: true } } } } } },
        },
    },
} satisfies Prisma.ProductSelect;

export type CatalogCardProduct = Prisma.ProductGetPayload<{ select: typeof catalogCard }>;

