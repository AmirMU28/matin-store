import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { expireUnpaidOrders } from "@/lib/order-expiry";
import { updateOrderFulfillment } from "@/lib/order-fulfillment";
import { resolveInventoryReview } from "@/lib/order-payment";
import AdminActionForm from "@/components/admin/AdminActionForm";
import OrderTools from "@/components/admin/OrderTools";
import { orderStatuses, orderTimeZone } from "../filters";
import { getOrderQuery } from "../query";

const formatDate = (date: Date) => date.toLocaleString("fa-IR", { timeZone: orderTimeZone, dateStyle: "medium", timeStyle: "short" });
const inputClass = "min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm";

export default async function AdminOrderDetailsPage({ params, searchParams }: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ back?: string | string[] }>;
}) {
    const session = await getServerSession(authOptions);
    if (session?.user?.role !== "ADMIN") redirect("/");
    const { id } = await params;
    await expireUnpaidOrders(new Date(), id);
    const { back } = await searchParams;
    const backParams = typeof back === "string" && back.startsWith("/admin/orders?")
        ? Object.fromEntries(new URLSearchParams(back.slice("/admin/orders?".length)))
        : {};
    const orderList = getOrderQuery(backParams, new Date()).href();

    const order = await db.order.findUnique({
        where: { id },
        include: {
            user: { select: { name: true, phoneNumber: true } },
            events: { orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 50 },
            items: { include: { variant: { include: {
                product: { select: { name: true } },
                options: { include: { option: { include: { attribute: true } } } },
            } } } },
        },
    });
    if (!order) redirect(orderList);

    async function changeStatus(data: FormData) {
        "use server";
        const session = await getServerSession(authOptions);
        if (session?.user?.role !== "ADMIN") return { text: "دسترسی غیرمجاز است.", error: true };
        const result = await updateOrderFulfillment(id, data);
        if (!result.error) {
            revalidatePath(`/admin/orders/${id}`);
            revalidatePath("/admin/orders");
        }
        return result;
    }

    async function addNote(data: FormData) {
        "use server";
        const session = await getServerSession(authOptions);
        if (session?.user?.role !== "ADMIN") return { text: "دسترسی غیرمجاز است.", error: true };
        const note = String(data.get("note") ?? "").trim();
        if (!note || note.length > 1000) return { text: "یادداشت باید بین ۱ تا ۱۰۰۰ نویسه باشد.", error: true };
        await db.orderEvent.create({ data: { orderId: id, note } });
        revalidatePath(`/admin/orders/${id}`);
        return { text: "یادداشت داخلی ثبت شد." };
    }

    async function allocateStock() {
        "use server";
        const session = await getServerSession(authOptions);
        if (session?.user?.role !== "ADMIN") return { text: "دسترسی غیرمجاز است.", error: true };
        if (!await resolveInventoryReview(id)) return { text: "موجودی آزاد فعلاً برای همهٔ اقلام کافی نیست.", error: true };
        revalidatePath(`/admin/orders/${id}`);
        revalidatePath("/admin/orders");
        return { text: "موجودی تخصیص داده شد." };
    }

    const recipient = [order.shippingAddress, `تلفن حساب مشتری: ${order.user.phoneNumber}`].filter(Boolean).join("\n");
    const lines = (includePrices: boolean) => order.items.map(({ id, quantity, priceAtSale, variant }) => (
        <li key={id} className="border-b border-border py-2 last:border-b-0">
            <strong>{variant.product.name}</strong>
            {variant.options.map(({ option }) => ` · ${option.attribute.name}: ${option.value}`)}
            { ` × ${quantity.toLocaleString("fa-IR")}`}
            {includePrices && <span className="ms-2 text-xs text-foreground/65">{(priceAtSale * quantity).toLocaleString("fa-IR")} تومان</span>}
        </li>
    ));
    const sent = order.status === "SHIPPED" || order.status === "DELIVERED";
    const timeline = [
        ...order.events.map(({ id, createdAt, status, note }) => ({ id, date: createdAt, text: note ?? (status ? orderStatuses[status] : "") })),
        { id: "created", date: order.createdAt, text: "ثبت سفارش" },
        ...(order.paidAt ? [{ id: "paid", date: order.paidAt, text: "تأیید پرداخت بانکی" }] : []),
    ].sort((a, b) => +b.date - +a.date);

    return (
        <section className="space-y-5">
            <header className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-black">سفارش <bdi>{order.orderNumber}</bdi></h1>
                    <span className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-bold ${sent ? "bg-emerald-100 text-emerald-900" : "bg-muted text-foreground"}`}>{orderStatuses[order.status]}</span>
                </div>
                <Link href={orderList} className="rounded-lg border border-border bg-card px-3 py-2 text-sm font-bold">بازگشت به سفارش‌ها</Link>
            </header>
            <div className="grid gap-4 xl:grid-cols-2">
                <section className="space-y-3 rounded-2xl border border-border bg-card p-5">
                    <h2 className="font-black">گیرنده و اقلام</h2>
                    <p className="text-sm">{order.user.name} · <bdi>{order.user.phoneNumber}</bdi></p>
                    <p className="text-sm">{order.shippingAddress || "نشانی ثبت نشده"}</p>
                    <ul className="text-sm">{lines(true)}</ul>
                    {order.refId && !order.inventoryReviewRequired && <OrderTools address={recipient}>
                        <h1 className="mb-4 text-xl font-bold">برگه بسته‌بندی متین هوم</h1>
                        <p>سفارش <bdi>{order.orderNumber}</bdi></p>
                        <p className="whitespace-pre-line">{recipient}</p>
                        <ul className="mt-4">{lines(false)}</ul>
                    </OrderTools>}
                </section>
                <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
                    <h2 className="font-black">پرداخت و ارسال</h2>
                    <p className="text-sm">مبلغ سفارش: <bdi>{order.totalAmount.toLocaleString("fa-IR")}</bdi> تومان</p>
                    <p className="text-sm">رسید بانکی: <bdi>{order.refId ?? "ثبت نشده"}</bdi></p>
                    {sent && (order.carrier || order.trackingCode) && <p className="text-sm">ارسال: {order.carrier || "شرکت حمل ثبت نشده"} · <bdi>{order.trackingCode || "بدون کد رهگیری"}</bdi></p>}
                    {order.inventoryReviewRequired && <div className="space-y-3 rounded-xl border border-amber-500/50 bg-amber-500/10 p-3">
                        <p className="text-sm">پرداخت تأیید شده است. پیش از ارسال، وضعیت کالا را با مشتری بررسی کنید و پس از تأمین موجودی را تخصیص دهید.</p>
                        <AdminActionForm action={allocateStock} label="بررسی و تخصیص موجودی">{null}</AdminActionForm>
                    </div>}
                    {order.refId && !order.inventoryReviewRequired && order.status !== "DELIVERED" ? <AdminActionForm action={changeStatus} label="ثبت تغییرات">
                        <label className="grid gap-1 text-xs">وضعیت
                            <select className={inputClass} name="status" defaultValue={order.status === "PAID" ? "PROCESSING" : "SHIPPED"}>
                                {order.status === "PAID" && <option value="PROCESSING">در حال پردازش</option>}
                                <option value="SHIPPED">ارسال‌شده</option>
                                {order.status === "SHIPPED" && <option value="DELIVERED">تحویل‌داده‌شده</option>}
                            </select>
                        </label>
                        <label className="grid gap-1 text-xs">شرکت حمل (اختیاری)<input className={inputClass} name="carrier" maxLength={100} defaultValue={order.carrier ?? ""} /></label>
                        <label className="grid gap-1 text-xs">کد رهگیری هنگام ثبت ارسال (اختیاری)<input className={inputClass} name="trackingCode" maxLength={100} defaultValue={order.trackingCode ?? ""} dir="ltr" /></label>
                    </AdminActionForm> : order.status === "PENDING" && <AdminActionForm action={changeStatus} label="لغو سفارش" danger confirmation="این سفارش در انتظار پرداخت لغو شود؟"><input type="hidden" name="status" value="CANCELLED" /></AdminActionForm>}
                </section>
            </div>
            <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
                <h2 className="font-black">تاریخچه و یادداشت‌های داخلی</h2>
                <AdminActionForm action={addNote} label="افزودن یادداشت">
                    <label className="grid w-full gap-1 text-xs">یادداشت داخلی
                        <textarea className={inputClass} name="note" maxLength={1000} rows={2} required />
                    </label>
                </AdminActionForm>
                <ol className="divide-y divide-border">
                    {timeline.map(({ id, date, text }) => <li key={id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                        <span className="whitespace-pre-wrap break-all">{text}</span><time className="text-xs text-foreground/65" dateTime={date.toISOString()}>{formatDate(date)}</time>
                    </li>)}
                </ol>
            </section>
        </section>
    );
}
