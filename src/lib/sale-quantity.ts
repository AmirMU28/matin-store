export function saleQuantityLimit(availability: string | undefined, recordedStock: number) {
    return availability === "SOURCED" ? Math.max(recordedStock, 999) : recordedStock;
}
