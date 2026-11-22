import type { OrderStatus } from "@prisma/client";

export const orderTimeZone = "Asia/Tehran";

export const orderPeriods = {
    all: "همه زمان‌ها",
    today: "امروز",
    last48hours: "۴۸ ساعت گذشته",
    last3days: "۳ روز گذشته",
    lastWeek: "۷ روز گذشته",
    thisMonth: "این ماه",
    lastMonth: "ماه گذشته",
    last3months: "سه ماه گذشته (۹۰ روز اخیر)",
} as const;

export const orderStatuses = {
    PENDING: "در انتظار پرداخت",
    PAID: "پرداخت‌شده",
    PROCESSING: "در حال پردازش",
    SHIPPED: "ارسال‌شده",
    DELIVERED: "تحویل‌داده‌شده",
    CANCELLED: "لغوشده",
} satisfies Record<OrderStatus, string>;

type OrderPeriod = keyof typeof orderPeriods;
const hour = 60 * 60 * 1000;
const day = 24 * hour;
const localTime = new Intl.DateTimeFormat("en-GB", {
    timeZone: orderTimeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
});
const persianDay = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", { timeZone: orderTimeZone, day: "numeric" });

export function resolveOrderFilters(query: { filter?: string | string[]; status?: string | string[] }) {
    const period = typeof query.filter === "string" && Object.hasOwn(orderPeriods, query.filter)
        ? query.filter as OrderPeriod
        : "all";
    const status = typeof query.status === "string" && Object.hasOwn(orderStatuses, query.status)
        ? query.status as OrderStatus
        : undefined;
    return { period, status };
}

export function orderDateRange(period: OrderPeriod, now: Date) {
    switch (period) {
        case "all": return undefined;
        case "last48hours": return { gte: new Date(now.getTime() - 48 * hour), lte: now };
        case "last3days": return { gte: new Date(now.getTime() - 3 * day), lte: now };
        case "lastWeek": return { gte: new Date(now.getTime() - 7 * day), lte: now };
        case "last3months": return { gte: new Date(now.getTime() - 90 * day), lte: now };
    }

    const [hours, minutes, seconds] = localTime.format(now).split(":").map(Number);
    const midnight = now.getTime() - hours * hour - minutes * 60_000 - seconds * 1000 - now.getMilliseconds();
    if (period === "today") return { gte: new Date(midnight), lte: now };

    const monthStart = midnight - (Number(persianDay.format(now)) - 1) * day;
    if (period === "thisMonth") return { gte: new Date(monthStart), lte: now };
    const previousMonthDays = Number(persianDay.format(new Date(monthStart - 1)));
    return { gte: new Date(monthStart - previousMonthDays * day), lt: new Date(monthStart) };
}
