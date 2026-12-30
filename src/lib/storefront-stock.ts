import type { ProductOptions } from "@/lib/catalog-card";
import { db } from "@/lib/db";
import { reservedQuantities } from "@/lib/payment-inventory";

// One grouped lookup per product. Do not write the display quantity to inventory.
export async function storefrontStock<T extends ProductOptions>(product: T) {
    if (product.availability !== "AVAILABLE") return product;
    const ids = product.variants.filter(v => v.isActive && v.stockCount > 0).map(v => v.id);
    if (!ids.length) return product;
    const held = await reservedQuantities(db, ids, new Date());
    if (!held.size) return product;
    return {
        ...product,
        variants: product.variants.map(variant => {
            const count = held.get(variant.id);
            if (!count) return variant;
            const stockCount = Math.max(0, variant.stockCount - count);
            return { ...variant, stockCount, temporarilyReserved: stockCount === 0 };
        }),
    };
}
