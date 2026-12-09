import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { expireUnpaidOrders } from "@/lib/order-expiry";
import OrderFilter from "./OrderFilter";
import { orderStatuses, orderTimeZone } from "./filters";
import { getOrderQuery, type OrderQuery } from "./query";

export const dynamic = "force-dynamic";

const pageSize = 20;
const statusStyle = {
    PENDING: "bg-amber-100 text-amber-900",
    PAID: "bg-sky-100 text-sky-900",
    PROCESSING: "bg-violet-100 text-violet-900",
    SHIPPED: "bg-emerald-100 text-emerald-900",
    DELIVERED: "bg-emerald-100 text-emerald-900",
    CANCELLED: "bg-red-100 text-red-900",
};

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<OrderQuery> }) {
    const session = await getServerSession(authOptions);
    if (session?.user?.role !== "ADMIN") redirect("/");

    const now = new Date();
    const { where, q, ready, paid, page, period, status, href } = getOrderQuery(await searchParams, now);
    await expireUnpaidOrders(now);
    const count = await db.order.count({ where });
    const pages = Math.max(1, Math.ceil(count / pageSize));
    const current = Math.min(page, pages);
    const orders = await db.order.findMany({
        where,
        include: {
            user: { select: { name: true, phoneNumber: true } },
            items: { select: {
                id: true,
                quantity: true,
                variant: { select: {
                    product: { select: { name: true } },
                    options: { select: { option: { select: { value: true, attribute: { select: { name: true } } } } } },
                } },
            } },
        },
        skip: (current - 1) * pageSize,
        take: pageSize,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });

    return (
        <section className="space-y-5">
            <header className="flex flex-wrap items-end justify-between gap-3">
                <div><h1 className="text-2xl font-black">{ready ? "صف آمادهٔ ارسال" : paid ? "فروش تأییدشده" : "سفارش‌ها"}</h1>
                    <p className="mt-1 text-sm text-foreground/65">{count.toLocaleString("fa-IR")} سفارش مطابق فیلترها</p></div>
                <Link href={ready ? "/admin/orders" : "/admin/orders?queue=ready"} className="rounded-xl border border-border bg-card px-4 py-2 text-sm font-bold hover:bg-muted">
                    {ready ? "همه سفارش‌ها" : "صف آمادهٔ ارسال"}
                </Link>
            </header>
            <OrderFilter key={href(1)} period={period} status={status} q={q} ready={ready} paid={paid} />
            {!orders.length && <p className="rounded-2xl border border-dashed border-border p-8 text-center text-foreground/65">سفارشی مطابق فیلترها پیدا نشد.</p>}
            <div className="overflow-hidden rounded-2xl border border-border bg-card empty:hidden">
                {orders.map((order) => (
                    <details key={order.id} className="group border-b border-border last:border-b-0">
                        <summary className="grid cursor-pointer list-none grid-cols-2 items-center gap-2 p-4 text-sm hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-primary sm:grid-cols-[1.6fr_1fr_1fr_auto]">
                            <span className="min-w-0"><strong className="block break-all" dir="ltr">{order.orderNumber}</strong>
                                <span className="block truncate text-foreground/65">{order.user.name || order.user.phoneNumber}</span></span>
                            <span className="justify-self-end sm:justify-self-start"><span className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${statusStyle[order.status]}`}>{orderStatuses[order.status]}</span></span>
                            <span className="font-semibold">{order.totalAmount.toLocaleString("fa-IR")} تومان</span>
                            <span className="justify-self-end text-xs text-foreground/65">{order.createdAt.toLocaleString("fa-IR", { timeZone: orderTimeZone, dateStyle: "short", timeStyle: "short" })} <span aria-hidden="true" className="inline-block group-open:rotate-180">⌄</span></span>
                        </summary>
                        <div className="space-y-3 border-t border-border bg-background/60 p-4 text-sm">
                            <p><strong>گیرنده و نشانی: </strong>{order.shippingAddress || "ثبت نشده"}</p>
                            {order.refId && <p><strong>رسید: </strong><bdi>{order.refId}</bdi></p>}
                            {order.inventoryReviewRequired && <p className="font-bold text-amber-800 dark:text-amber-300">پرداخت ثبت شده و موجودی نیاز به بررسی دارد.</p>}
                            <ul className="space-y-1">
                                {order.items.map((item) => <li key={item.id}>
                                    {item.variant.product.name}
                                    {item.variant.options.map(({ option }) => ` · ${option.attribute.name}: ${option.value}`)}
                                    { ` × ${item.quantity.toLocaleString("fa-IR")}`}
                                </li>)}
                            </ul>
                            <Link className="inline-flex rounded-lg border border-border px-3 py-2 font-bold hover:bg-muted" href={`/admin/orders/${order.id}?back=${encodeURIComponent(href(current))}`}>جزئیات و عملیات سفارش</Link>
                        </div>
                    </details>
                ))}
            </div>
            {pages > 1 && <nav aria-label="صفحه‌بندی سفارش‌ها" className="flex items-center justify-between gap-3 text-sm">
                {current > 1 ? <Link href={href(current - 1)} className="rounded-lg border border-border px-3 py-2">قبلی</Link> : <span />}
                <span>صفحه {current.toLocaleString("fa-IR")} از {pages.toLocaleString("fa-IR")}</span>
                {current < pages ? <Link href={href(current + 1)} className="rounded-lg border border-border px-3 py-2">بعدی</Link> : <span />}
            </nav>}
        </section>
    );
}
