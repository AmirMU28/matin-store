export function discountedPrice(price: number, variantDiscount: number, productDiscount: number) {
    const discount = variantDiscount > 0 ? variantDiscount : productDiscount;
    return discount > 0 ? price - Math.floor((price * discount) / 100) : price;
}

export function defaultProductVariant<T extends { stockCount: number }>(variants: readonly T[]) {
    return variants.find((variant) => variant.stockCount > 0) ?? variants[0];
}
