import AdminActionForm from "@/components/admin/AdminActionForm";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Layers, Plus } from "lucide-react";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

type Props = { params: Promise<{ id: string }> };

function variantValues(formData: FormData, suffix = "") {
    function integer(field: string, minimum: number, maximum: number) {
        const value = formData.get(field + suffix);
        if (typeof value !== "string" || !/^-?\d+$/.test(value)) return NaN;
        const n = Number(value);
        return Number.isInteger(n) && n >= minimum && n <= maximum ? n : NaN;
    }
    const price = integer("price", 1, 2147483647);
    const stockCount = integer("stockCount", -2147483648, 2147483647);
    const discountPercent = integer("discountPercent", 0, 100);
    return [price, stockCount, discountPercent].every(Number.isFinite) ? { price, stockCount, discountPercent } : null;
}

export default async function ManageVariantsPage({ params }: Props) {
    const resolvedParams = await params;
    const productId = resolvedParams.id;

    // ۱. دریافت محصول و واریانت‌های فعلی
    const product = await db.product.findUnique({
        where: { id: productId },
        include: {
            variants: {
                orderBy: { sku: "asc" },
                include: {
                    options: {
                        include: {
                            option: { include: { attribute: true } }
                        }
                    }
                }
            }
        }
    });

    if (!product) redirect("/admin/products");
    const slug = product.slug;

    // ۲. دریافت تمام ویژگی‌ها
    const attributes = await db.attribute.findMany({
        include: { options: true }
    });

    // اکشن اول: افزودن واریانت
    async function addVariant(formData: FormData) {
        "use server";
        const session = await getServerSession(authOptions);
        if (!session?.user || session.user.role !== "ADMIN") {
            throw new Error("دسترسی غیرمجاز! شما ادمین نیستید.");
        }

        const values = variantValues(formData);
        if (!values) return { text: "قیمت، موجودی یا تخفیف نامعتبر است.", error: true };

        const optionIds: string[] = [];
        for (const [key, value] of formData.entries()) {
            if (key.startsWith("attribute_") && value) {
                optionIds.push(value as string);
            }
        }

        await db.variant.create({
            data: {
                productId,
                ...values,
                sku: `SKU-${randomUUID().slice(0, 12).toUpperCase()}`,
                options: {
                    create: optionIds.map(oId => ({ optionId: oId }))
                }
            }
        });
        revalidatePath(`/admin/products/${productId}/variants`);
        revalidatePath(`/products/${slug}`);
        return { text: "تنوع جدید ساخته شد." };
    }

    async function saveVariants(formData: FormData) {
        "use server";
        const session = await getServerSession(authOptions);
        if (session?.user?.role !== "ADMIN") return { text: "دسترسی غیرمجاز است.", error: true };
        const ids = [...new Set(formData.getAll("variantId"))];
        if (!ids.length || ids.some((id) => typeof id !== "string")) return { text: "تنوع نامعتبر است.", error: true };

        const changes = ids.map((entry) => {
            const id = String(entry);
            return { id, values: variantValues(formData, `:${id}`) };
        });
        if (changes.some(({ values }) => !values)) return { text: "قیمت، موجودی یا تخفیف یکی از تنوع‌ها نامعتبر است.", error: true };

        await db.$transaction(async (tx) => {
            for (const { id, values } of changes) {
                if (!values) throw new Error("Invalid variant values");
                await tx.variant.update({ where: { id, productId }, data: values });
            }
        });
        revalidatePath(`/admin/products/${productId}/variants`);
        revalidatePath(`/products/${slug}`);
        return { text: "قیمت، موجودی و تخفیف تنوع‌ها ذخیره شد." };
    }

    async function deactivateVariant(formData: FormData) {
        "use server";
        const session = await getServerSession(authOptions);
        if (session?.user?.role !== "ADMIN") return { text: "دسترسی غیرمجاز است.", error: true };
        const id = formData.get("variantId");
        if (typeof id !== "string") return { text: "تنوع نامعتبر است.", error: true };
        const active = formData.get("active") === "true";
        await db.variant.update({ where: { id, productId }, data: { isActive: active } });
        revalidatePath(`/admin/products/${productId}/variants`);
        revalidatePath(`/products/${slug}`);
        return { text: active ? "تنوع فعال شد." : "تنوع غیرفعال شد. سوابق سفارش حفظ شدند." };
    }

    return (
        <div className="space-y-8 max-w-5xl mx-auto px-4 sm:px-6 py-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-black text-foreground">مدیریت واریانت‌ها</h1>
                    <p className="text-xs text-foreground/50 mt-1">محصول: {product?.name}</p>
                </div>
                <Link href={`/admin/products/${productId}/edit`}>
                    <Button variant="outline" size="sm" className="rounded-xl">بازگشت به مشخصات</Button>
                </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* فرم افزودن */}
                <AdminActionForm action={addVariant} label="ساخت تنوع" fieldsClassName="grid gap-3" className="lg:col-span-1 bg-card p-6 rounded-3xl border border-border/50 shadow-sm space-y-6 h-fit lg:sticky lg:top-6">
                    <div className="flex items-center gap-2 border-b border-border/50 pb-3">
                        <Plus className="w-5 h-5 text-primary" />
                        <h2 className="font-bold text-sm text-foreground">افزودن تنوع جدید</h2>
                    </div>

                    <div className="space-y-4">
                        {attributes.map((attr) => (
                            <div key={attr.id} className="space-y-1.5">
                                <label className="text-xs font-bold text-foreground/70">{attr.name}</label>
                                <select
                                    name={`attribute_${attr.id}`}
                                    className="w-full h-11 rounded-xl bg-background border border-border/50 px-3 text-xs outline-none focus:border-primary"
                                >
                                    <option value="">-- بدون {attr.name} --</option>
                                    {attr.options.map(opt => (
                                        <option key={opt.id} value={opt.id}>{opt.value}</option>
                                    ))}
                                </select>
                            </div>
                        ))}
                    </div>

                    <div className="space-y-4 pt-4 border-t border-border/50">
                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-foreground/70">قیمت (تومان)</label>
                            <Input name="price" type="number" required defaultValue={product?.basePrice} className="h-11 bg-background dir-ltr text-right" />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-foreground/70">موجودی انبار</label>
                            <Input name="stockCount" type="number" required defaultValue={product?.stock} className="h-11 bg-background dir-ltr text-right" />
                        </div>
                        <div className="space-y-1.5 pt-2">
                            <label className="text-xs font-bold text-foreground/70 text-red-500">درصد تخفیف</label>
                            <Input name="discountPercent" type="number" min="0" max="100" defaultValue="0" className="h-11 bg-background dir-ltr text-right border-red-500/30" />
                        </div>
                    </div>

                </AdminActionForm>

                {/* لیست و فرم‌های ویرایش سریع */}
                <div className="lg:col-span-2 space-y-4">
                    <div className="flex items-center gap-2 border-b border-border/50 pb-3 px-2">
                        <Layers className="w-5 h-5 text-secondary" />
                        <h2 className="font-bold text-sm text-foreground">واریانت‌های موجود ({product?.variants.length})</h2>
                    </div>

                    <div className="grid gap-3">
                        {product.variants.length > 0 && <>
                            <AdminActionForm action={saveVariants} label="ذخیره همه تنوع‌ها" fieldsClassName="grid gap-3">
                                {product.variants.map((variant) => (
                                    <div key={variant.id} className="grid gap-3 rounded-xl border border-border bg-background p-3 sm:grid-cols-3">
                                        <div className="text-sm font-bold sm:col-span-3">
                                            {variant.options.map(({ option }) => `${option.attribute.name}: ${option.value}`).join("، ") || "بدون ویژگی"}
                                            {" · "}<bdi>{variant.sku}</bdi>{!variant.isActive && " · غیرفعال"}
                                        </div>
                                        <input name="variantId" type="hidden" value={variant.id} />
                                        <label className="grid gap-1 text-xs">قیمت (تومان)<Input type="number" min={1} name={`price:${variant.id}`} defaultValue={variant.price} required /></label>
                                        <label className="grid gap-1 text-xs">موجودی ثبت‌شده<Input type="number" name={`stockCount:${variant.id}`} defaultValue={variant.stockCount} required /></label>
                                        <label className="grid gap-1 text-xs">درصد تخفیف<Input type="number" min={0} max={100} name={`discountPercent:${variant.id}`} defaultValue={variant.discountPercent} required /></label>
                                    </div>
                                ))}
                            </AdminActionForm>
                            <details className="rounded-xl border border-border p-3">
                                <summary className="cursor-pointer text-sm font-bold">فعال یا غیرفعال کردن تنوع‌ها</summary>
                                <ul className="mt-2 divide-y divide-border">
                                    {product.variants.map((variant) => <li key={variant.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                                        <span>{variant.options.map(({ option }) => option.value).join("، ")} <bdi>{variant.sku}</bdi></span>
                                        <AdminActionForm action={deactivateVariant} label={variant.isActive ? "غیرفعال کردن" : "فعال کردن"} danger={variant.isActive}
                                            confirmation={variant.isActive ? `تنوع ${variant.sku} از فروش خارج شود؟ سوابق سفارش حفظ می‌شوند.` : undefined}>
                                            <input type="hidden" name="variantId" value={variant.id} />
                                            <input type="hidden" name="active" value={String(!variant.isActive)} />
                                        </AdminActionForm>
                                    </li>)}
                                </ul>
                            </details>
                        </>}

                        {product?.variants.length === 0 && (
                            <div className="p-8 text-center bg-background rounded-2xl border border-dashed border-border/80">
                                <p className="text-xs font-bold text-foreground/50">هنوز هیچ واریانتی برای این محصول ثبت نشده است.</p>
                            </div>
                        )}
                    </div>
                </div>

            </div>
        </div>
    );
}
