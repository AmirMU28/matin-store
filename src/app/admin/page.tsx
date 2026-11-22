import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { Award, ArrowUpLeft, CircleDollarSign, MessageSquare, Package, Truck } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { orderDateRange, orderTimeZone } from "./orders/filters";
import SalesChart from "@/components/admin/SalesChart";

export default async function AdminDashboardPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
    const session = await getServerSession(authOptions);

    if (session?.user?.role !== "ADMIN") redirect("/");
    const days = (await searchParams).days === "30" ? 30 : 7;
    const now = new Date();
    const today = orderDateRange("today", now)!.gte;
    const dayMs = 86_400_000;
    const start = new Date(+today - (days - 1) * dayMs);
    const dailyKey = new Intl.DateTimeFormat("en-CA", { timeZone: orderTimeZone, dateStyle: "short" });
    const label = new Intl.DateTimeFormat("fa-IR", { timeZone: orderTimeZone, month: "short", day: "numeric" });

    const paidOrders = {
        refId: { not: null },
        status: { in: ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] },
    } satisfies import("@prisma/client").Prisma.OrderWhereInput;

    const [validOrders, salesByVariant, ready, unreviewed, todayRevenue, lifetimeRevenue, totalOrders, totalProducts, totalCustomers] = await Promise.all([
        db.order.findMany({
            where: { ...paidOrders, OR: [{ paidAt: { gte: start, lte: now } }, { paidAt: null, createdAt: { gte: start, lte: now } }] },
            select: { totalAmount: true, paidAt: true, createdAt: true },
        }),
        db.orderItem.groupBy({ by: ["variantId"], where: { order: paidOrders }, _sum: { quantity: true } }),
        db.order.count({ where: { ...paidOrders, status: { in: ["PAID", "PROCESSING"] } } }),
        db.review.count({ where: { isApproved: false, parentId: null } }),
        db.order.aggregate({ where: { ...paidOrders, OR: [{ paidAt: { gte: today, lte: now } }, { paidAt: null, createdAt: { gte: today, lte: now } }] }, _sum: { totalAmount: true } }),
        db.order.aggregate({ where: paidOrders, _sum: { totalAmount: true } }),
        db.order.count(),
        db.product.count(),
        db.user.count(),
    ]);
    const dailyTotals = new Map<string, number>();
    for (const order of validOrders) {
        const day = dailyKey.format(order.paidAt ?? order.createdAt);
        dailyTotals.set(day, (dailyTotals.get(day) ?? 0) + order.totalAmount);
    }
    const chart = Array.from({ length: days }, (_, index) => {
        const date = new Date(+start + index * dayMs);
        return { date: label.format(date), amount: dailyTotals.get(dailyKey.format(date)) ?? 0 };
    });

    const variants = await db.variant.findMany({
        where: { id: { in: salesByVariant.map(({ variantId }) => variantId) } },
        select: {
            id: true,
            sku: true,
            product: {
                select: {
                    id: true,
                    name: true,
                },
            },
            options: { orderBy: { optionId: "asc" }, select: { option: { select: { value: true, attribute: { select: { name: true } } } } } },
        },
    });

    const quantities = new Map(salesByVariant.map(({ variantId, _sum }) => [variantId, _sum.quantity ?? 0]));
    const salesByProduct = new Map<string, {
        id: string;
        name: string;
        totalSold: number;
        variants: { id: string; label: string; sold: number }[];
    }>();
    for (const variant of variants) {
        const { product } = variant;
        const sold = quantities.get(variant.id) ?? 0;
        const totals = salesByProduct.get(product.id) ?? {
            id: product.id,
            name: product.name,
            totalSold: 0,
            variants: [],
        };
        const label = variant.options.map(({ option }) => `${option.attribute.name}: ${option.value}`).join("، ");
        totals.totalSold += sold;
        totals.variants.push({ id: variant.id, label: label ? `${label} · ${variant.sku}` : variant.sku, sold });
        salesByProduct.set(product.id, totals);
    }
    const topProducts = [...salesByProduct.values()]
        .sort((a, b) => b.totalSold - a.totalSold || a.id.localeCompare(b.id))
        .slice(0, 5);

    const metrics = [
        { label: "فروش تأییدشده امروز", value: `${(todayRevenue._sum.totalAmount ?? 0).toLocaleString("fa-IR")} تومان`, href: "/admin/orders?queue=paid&filter=today", icon: CircleDollarSign, color: "bg-emerald-100 text-emerald-900" },
        { label: "آماده‌سازی و ارسال", value: `${ready.toLocaleString("fa-IR")} سفارش`, href: "/admin/orders?queue=ready", icon: Truck, color: "bg-amber-100 text-amber-900" },
        { label: "نظر در انتظار بررسی", value: `${unreviewed.toLocaleString("fa-IR")} نظر`, href: "/admin/reviews?status=pending", icon: MessageSquare, color: "bg-sky-100 text-sky-900" },
    ];

    return (
        <section className="space-y-5">
            <header className="rounded-3xl bg-[#202826] px-5 py-6 text-white sm:px-7">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div><h1 className="text-2xl font-black sm:text-3xl">داشبورد فروشگاه</h1>
                        <p className="mt-2 text-sm text-white/75">{now.toLocaleDateString("fa-IR", { timeZone: orderTimeZone, dateStyle: "full" })}</p></div>
                    <Link href="/admin/orders?queue=ready" className="flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-bold text-[#202826]">مشاهده صف ارسال <ArrowUpLeft className="size-4" /></Link>
                </div>
            </header>
            <div className="grid gap-3 sm:grid-cols-3">
                {metrics.map(({ label, value, href, icon: Icon, color }) => <Link key={href} href={href} className="group rounded-2xl border border-border bg-card p-4 hover:border-primary focus-visible:outline-2 focus-visible:outline-primary">
                    <div className="mb-3 flex items-center justify-between"><span className={`rounded-xl p-2 ${color}`}><Icon className="size-5" /></span><ArrowUpLeft className="size-4 text-foreground/50 group-hover:text-foreground" /></div>
                    <p className="text-sm text-foreground/65">{label}</p><p className="mt-1 text-lg font-black">{value}</p>
                </Link>)}
            </div>
            <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] xl:items-start">
                <section className="min-w-0 rounded-2xl border border-border bg-card p-5" id="sales">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-black">فروش روزانه</h2>
                        <nav aria-label="بازهٔ نمودار" className="flex gap-1 rounded-xl bg-muted p-1 text-xs">
                            {[7, 30].map((range) => <Link key={range} href={`/admin?days=${range}#sales`} aria-current={days === range ? "true" : undefined} className={`rounded-lg px-2.5 py-1.5 ${days === range ? "bg-card font-bold shadow-sm" : ""}`}>{range.toLocaleString("fa-IR")} روز</Link>)}
                        </nav>
                    </div>
                    <SalesChart data={chart} />
                </section>
                <section className="rounded-2xl border border-border bg-card p-5">
                    <h2 className="flex items-center gap-2 font-black"><Award className="size-5 text-amber-700" /> محصولات پرفروش</h2>
                    {topProducts.length ? <ol className="mt-3 divide-y divide-border">
                        {topProducts.map((product, index) => <li key={product.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-3">
                            <span className="flex size-8 items-center justify-center rounded-full bg-muted text-xs font-bold">{(index + 1).toLocaleString("fa-IR")}</span>
                            <div><Link href={`/admin/products/${product.id}/variants`} className="font-bold hover:underline">{product.name}</Link>
                                <p className="mt-1 text-xs text-foreground/65">مجموع فروش: {product.totalSold.toLocaleString("fa-IR")} عدد</p>
                                <ul className="mt-2 space-y-1 text-xs">{product.variants.sort((a, b) => b.sold - a.sold).map(({ id, label, sold }) => <li key={id} className="flex flex-wrap justify-between gap-x-2"><span>{label}</span><span>{sold.toLocaleString("fa-IR")} عدد</span></li>)}</ul>
                            </div>
                        </li>)}
                    </ol> : <p className="mt-4 flex items-center gap-2 text-sm text-foreground/65"><Package className="size-4" /> هنوز فروشی ثبت نشده است.</p>}
                </section>
            </div>
            <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-border bg-card p-4 lg:grid-cols-4">
                {[
                    ["کل فروش تأییدشده", `${(lifetimeRevenue._sum.totalAmount ?? 0).toLocaleString("fa-IR")} تومان`],
                    ["کل سفارش‌ها", totalOrders.toLocaleString("fa-IR")],
                    ["کل محصولات", totalProducts.toLocaleString("fa-IR")],
                    ["کاربران ثبت‌نامی", totalCustomers.toLocaleString("fa-IR")],
                ].map(([label, value]) => <div key={label} className="min-w-0">
                    <dt className="text-xs text-foreground/65">{label}</dt><dd className="mt-1 break-words text-sm font-bold">{value}</dd>
                </div>)}
            </dl>
        </section>
    );
}
