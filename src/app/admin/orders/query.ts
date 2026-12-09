import type { Prisma } from "@prisma/client";
import { orderDateRange, resolveOrderFilters } from "./filters";

export type OrderQuery = Record<string, string | string[] | undefined>;

export function getOrderQuery(query: OrderQuery, now: Date) {
    const { period, status } = resolveOrderFilters(query);
    const q = typeof query.q === "string" ? query.q.trim().slice(0, 100) : "";
    const ready = query.queue === "ready";
    const paid = query.queue === "paid";
    const range = orderDateRange(period, now);
    const page = typeof query.page === "string" && /^\d{1,7}$/.test(query.page) ? Math.max(1, Number(query.page)) : 1;
    const normalized = q.replace(/[۰-۹٠-٩]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩".indexOf(digit) % 10));
    const where: Prisma.OrderWhereInput = {
        status: ready ? { in: ["PAID", "PROCESSING"] } : paid ? { in: ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] } : status,
        refId: ready || paid ? { not: null } : undefined,
        inventoryReviewRequired: ready ? false : undefined,
        createdAt: paid ? undefined : range,
        AND: paid && range ? [{ OR: [{ paidAt: range }, { paidAt: null, createdAt: range }] }] : undefined,
        OR: q ? [
            { orderNumber: { contains: normalized, mode: "insensitive" } },
            { refId: { contains: normalized } },
            { user: { OR: [{ name: { contains: q, mode: "insensitive" } }, { phoneNumber: { contains: normalized } }] } },
        ] : undefined,
    };

    function href(pageNumber = page) {
        const params = new URLSearchParams();
        if (period !== "all") params.set("filter", period);
        if (ready) params.set("queue", "ready");
        else if (paid) params.set("queue", "paid");
        else if (status) params.set("status", status);
        if (q) params.set("q", q);
        if (pageNumber > 1) params.set("page", String(pageNumber));
        return params.size ? `/admin/orders?${params}` : "/admin/orders";
    }
    return { where, q, ready, paid, page, period, status, href };
}
