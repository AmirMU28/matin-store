"use client";

import { useEffect, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { orderPeriods, orderStatuses } from "./filters";

const selectClass = "w-full rounded-xl border border-border/50 bg-background px-3 py-2 text-sm font-bold text-foreground focus-visible:outline-2 focus-visible:outline-primary";

export default function OrderFilter({ period, status, q, ready, paid }: {
    period: keyof typeof orderPeriods;
    status?: keyof typeof orderStatuses;
    q: string;
    ready: boolean;
    paid: boolean;
}) {
    const router = useRouter();

    useEffect(() => {
        const timer = window.setInterval(() => {
            if (document.visibilityState === "visible") router.refresh();
        }, 30_000);
        return () => window.clearInterval(timer);
    }, [router]);

    function updateFilters(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        const query = new URLSearchParams();
        const period = String(fields.get("filter"));
        const status = String(fields.get("status"));
        if (period !== "all") query.set("filter", period);
        if (status === "ready" || status === "paid") query.set("queue", status);
        else if (status !== "all") query.set("status", status);
        const search = String(fields.get("q") ?? "").trim();
        if (search) query.set("q", search);
        router.replace(query.size ? `/admin/orders?${query}` : "/admin/orders", { scroll: false });
    }

    return (
        <form onSubmit={updateFilters} className="grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2 xl:grid-cols-[minmax(12rem,1fr)_11rem_12rem_auto] xl:items-end">
            <label className="space-y-1 text-xs font-medium">
                <span className="block">جست‌وجوی سفارش</span>
                <input name="q" type="search" maxLength={100} defaultValue={q} placeholder="شماره سفارش، نام، موبایل یا رسید" className={selectClass} />
            </label>
            <label className="space-y-1 text-xs font-medium">
                <span className="block">وضعیت سفارش</span>
                <select name="status" defaultValue={ready ? "ready" : paid ? "paid" : status ?? "all"} className={selectClass}>
                    <option value="all">همه وضعیت‌ها</option>
                    <option value="ready">صف آمادهٔ ارسال</option>
                    <option value="paid">فروش تأییدشده</option>
                    {Object.entries(orderStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
            </label>
            <label className="space-y-1 text-xs font-medium">
                <span className="block">زمان ثبت سفارش</span>
                <select name="filter" defaultValue={period} className={selectClass}>
                    {Object.entries(orderPeriods).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
            </label>
            <button type="submit" className="rounded-xl bg-foreground px-4 py-2 text-sm font-bold text-background">اعمال فیلترها</button>
        </form>
    );
}
