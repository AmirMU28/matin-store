export type CatalogQuery = { page?: string | string[]; search?: string | string[] };

export const catalogPageSize = 15;

export function catalogPage(value?: string | string[]) {
    return typeof value === "string" && /^[1-9]\d{0,5}$/.test(value) ? Number(value) : 1;
}

export function listingPath(path: string, page: number, search = "") {
    const query = new URLSearchParams();
    if (search) query.set("search", search);
    if (page > 1) query.set("page", String(page));
    return query.size ? `${path}?${query}` : path;
}
