import Link from "next/link";
import { revalidatePath, updateTag } from "next/cache";
import { storefrontCategoryTag } from "@/lib/storefront-cache-tags";
import { getServerSession } from "next-auth";
import type { Prisma } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import AdminActionForm from "@/components/admin/AdminActionForm";

const availabilityLabels = {
    AVAILABLE: "قابل سفارش",
    SOURCED: "قابل تهیه از بازار",
    UNAVAILABLE: "موقتاً غیرقابل سفارش",
};
const inputClass = "min-w-0 rounded-xl border border-border bg-background px-3 py-2 text-sm";

export default async function ProductsAdminPage({ searchParams }: {
    searchParams: Promise<{ q?: string; category?: string; archive?: string; page?: string }>;
}) {
    const query = await searchParams;
    const q = typeof query.q === "string" ? query.q.trim().slice(0, 100) : "";
    const category = typeof query.category === "string" ? query.category : "";
    const archived = query.archive === "archived";
    const requested = typeof query.page === "string" && /^\d{1,7}$/.test(query.page) ? Math.max(1, Number(query.page)) : 1;
    const where: Prisma.ProductWhereInput = {
        isArchived: archived,
        categoryId: category || undefined,
        OR: q ? [{ name: { contains: q, mode: "insensitive" } }, { variants: { some: { sku: { contains: q, mode: "insensitive" } } } }] : undefined,
    };
    const [categories, count] = await Promise.all([
        db.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
        db.product.count({ where }),
    ]);
    const pageSize = 20;
    const lastPage = Math.max(1, Math.ceil(count / pageSize));
    const page = Math.min(requested, lastPage);
    const products = await db.product.findMany({
        where, skip: (page - 1) * pageSize, take: pageSize,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        include: {
            category: { select: { name: true } },
            _count: { select: { variants: true } },
            variants: q ? { where: { sku: { contains: q, mode: "insensitive" } }, select: { sku: true }, take: 5 } : false,
        },
    });

    function href(page: number) {
        const params = new URLSearchParams({ page: String(page) });
        if (q) params.set("q", q);
        if (category) params.set("category", category);
        if (archived) params.set("archive", "archived");
        return `/admin/products?${params}`;
    }

    async function saveAvailability(data: FormData) {
        "use server";
        const session = await getServerSession(authOptions);
        if (session?.user?.role !== "ADMIN") return { text: "دسترسی غیرمجاز است.", error: true };
        const id = data.get("id");
        const availability = data.get("availability");
        if (typeof id !== "string" || (availability !== "AVAILABLE" && availability !== "SOURCED" && availability !== "UNAVAILABLE")) {
            return { text: "وضعیت فروش نامعتبر است.", error: true };
        }
        const product = await db.product.update({ where: { id }, data: { availability }, select: { slug: true } });
        revalidatePath("/admin/products");
        revalidatePath(`/products/${product.slug}`);
        return { text: "وضعیت فروش ذخیره شد." };
    }

    async function toggleArchive(data: FormData) {
        "use server";
        const session = await getServerSession(authOptions);
        if (session?.user?.role !== "ADMIN") return { text: "دسترسی غیرمجاز است.", error: true };
        const id = data.get("id");
        if (typeof id !== "string") return { text: "محصول نامعتبر است.", error: true };
        const product = await db.product.update({ where: { id }, data: { isArchived: !archived }, select: { slug: true } });
        updateTag(storefrontCategoryTag);
        revalidatePath("/admin/products");
        revalidatePath(`/products/${product.slug}`);
        revalidatePath("/products");
        revalidatePath("/");
        return { text: archived ? "محصول از بایگانی خارج شد." : "محصول بایگانی شد." };
    }

    return <section className="space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
            <div><h1 className="text-2xl font-black">محصولات</h1><p className="text-sm text-foreground/65">{count.toLocaleString("fa-IR")} محصول</p></div>
            <Link href="/admin/products/new" className="rounded-xl bg-foreground px-4 py-2 text-sm font-bold text-background">افزودن محصول</Link>
        </header>
        <form method="get" className="grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_auto] xl:items-end">
            <label className="grid gap-1 text-xs">نام محصول یا SKU<input className={inputClass} type="search" name="q" maxLength={100} defaultValue={q} /></label>
            <label className="grid gap-1 text-xs">دسته‌بندی<select className={inputClass} name="category" defaultValue={category}><option value="">همه دسته‌ها</option>{categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</select></label>
            <label className="grid gap-1 text-xs">وضعیت بایگانی<select className={inputClass} name="archive" defaultValue={archived ? "archived" : "active"}><option value="active">محصولات فعال</option><option value="archived">بایگانی</option></select></label>
            <button type="submit" className="rounded-xl border border-border px-4 py-2 text-sm font-bold hover:bg-muted">اعمال فیلترها</button>
        </form>
        {products.length === 0 && <p className="rounded-xl border border-dashed border-border p-6 text-center">محصولی مطابق فیلترها پیدا نشد.</p>}
        <ul className="space-y-3">
            {products.map((product) => <li key={product.id} className="grid gap-4 rounded-2xl border border-border bg-card p-4 xl:grid-cols-[1fr_auto]">
                <div>
                    <h2 className="font-black">{product.name}</h2>
                    <p className="mt-1 text-xs text-foreground/65">{product.category.name} · {product.basePrice.toLocaleString("fa-IR")} تومان · {product._count.variants.toLocaleString("fa-IR")} تنوع</p>
                    <p className="mt-1 text-xs font-semibold">{archived ? "بایگانی‌شده" : availabilityLabels[product.availability]}</p>
                    {product.variants?.map(({ sku }) => <span key={sku} dir="ltr" className="me-1 mt-1 inline-block rounded bg-muted px-2 text-xs">{sku}</span>)}
                    <div className="mt-3 flex gap-3 text-sm font-semibold">
                        <Link href={`/admin/products/${product.id}/variants`} className="underline underline-offset-4">تنوع‌ها</Link>
                        <Link href={`/admin/products/${product.id}/edit`} className="underline underline-offset-4">ویرایش محصول</Link>
                    </div>
                </div>
                <div className="space-y-3">
                    {!archived && <AdminActionForm action={saveAvailability} label="ذخیره وضعیت">
                        <input type="hidden" name="id" value={product.id} />
                        <label className="grid gap-1 text-xs">وضعیت فروش<select name="availability" className={inputClass} defaultValue={product.availability}>
                            {Object.entries(availabilityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                        </select></label>
                    </AdminActionForm>}
                    <AdminActionForm key={String(archived)} action={toggleArchive} announceSuccess label={archived ? "بازگردانی" : "بایگانی"} danger={!archived}
                        confirmation={archived ? undefined : `«${product.name}» از فروشگاه پنهان شود؟ سوابق سفارش حفظ می‌شوند.`}>
                        <input type="hidden" name="id" value={product.id} />
                    </AdminActionForm>
                </div>
            </li>)}
        </ul>
        {lastPage > 1 && <nav aria-label="صفحه‌بندی محصولات" className="flex justify-between text-sm">
            {page > 1 ? <Link href={href(page - 1)}>قبلی</Link> : <span />}
            <span>صفحه {page.toLocaleString("fa-IR")} از {lastPage.toLocaleString("fa-IR")}</span>
            {page < lastPage ? <Link href={href(page + 1)}>بعدی</Link> : <span />}
        </nav>}
    </section>;
}
