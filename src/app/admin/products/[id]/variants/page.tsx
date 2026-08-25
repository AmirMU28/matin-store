import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Trash2, Layers, Plus, Save } from "lucide-react";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

type Props = { params: Promise<{ id: string }> };

export default async function ManageVariantsPage({ params }: Props) {
    const resolvedParams = await params;
    const productId = resolvedParams.id;

    // ۱. دریافت محصول و واریانت‌های فعلی
    const product = await db.product.findUnique({
        where: { id: productId, isArchived: false },
        include: {
            variants: {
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

        const price = parseInt(formData.get("price") as string);
        const stockCount = parseInt(formData.get("stockCount") as string);
        const discountPercent = parseInt(formData.get("discountPercent") as string) || 0;

        const optionIds: string[] = [];
        for (const [key, value] of formData.entries()) {
            if (key.startsWith("attribute_") && value) {
                optionIds.push(value as string);
            }
        }

        await db.variant.create({
            data: {
                productId,
                price,
                stockCount,
                discountPercent,
                sku: `SKU-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
                options: {
                    create: optionIds.map(oId => ({ optionId: oId }))
                }
            }
        });
        revalidatePath(`/admin/products/${productId}/variants`);
    }

    // 🔥 اکشن جدید: ویرایش واریانت (موجودی، قیمت و تخفیف)
    async function updateVariant(formData: FormData) {
        "use server";
        const session = await getServerSession(authOptions);
        if (!session?.user || session.user.role !== "ADMIN") {
            throw new Error("دسترسی غیرمجاز!");
        }

        const variantId = formData.get("variantId") as string;
        const price = parseInt(formData.get("price") as string);
        const stockCount = parseInt(formData.get("stockCount") as string);
        const discountPercent = parseInt(formData.get("discountPercent") as string) || 0;

        await db.variant.update({
            where: { id: variantId },
            data: { price, stockCount, discountPercent }
        });

        revalidatePath(`/admin/products/${productId}/variants`);
    }

    // اکشن سوم: حذف واریانت
    async function deleteVariant(formData: FormData) {
        "use server";
        const session = await getServerSession(authOptions);
        if (!session?.user || session.user.role !== "ADMIN") {
            throw new Error("دسترسی غیرمجاز!");
        }
        const variantId = formData.get("variantId") as string;

        // نکته امنیتی: اگر این واریانت در فاکتوری باشد، دیتابیس ارور P2003 می‌دهد. 
        // در صورت نیاز منطقِ پیدا کردن OrderItem را که قبلاً یاد گرفتیم اینجا هم اضافه کن.
        await db.variant.delete({ where: { id: variantId } });
        revalidatePath(`/admin/products/${productId}/variants`);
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
                <form action={addVariant} className="lg:col-span-1 bg-card p-6 rounded-3xl border border-border/50 shadow-sm space-y-6 h-fit lg:sticky lg:top-6">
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

                    <Button type="submit" className="w-full h-11 rounded-xl font-bold">ذخیره واریانت</Button>
                </form>

                {/* لیست و فرم‌های ویرایش سریع */}
                <div className="lg:col-span-2 space-y-4">
                    <div className="flex items-center gap-2 border-b border-border/50 pb-3 px-2">
                        <Layers className="w-5 h-5 text-secondary" />
                        <h2 className="font-bold text-sm text-foreground">واریانت‌های موجود ({product?.variants.length})</h2>
                    </div>

                    <div className="grid gap-3">
                        {product?.variants.map((v) => (
                            <div key={v.id} className="bg-background p-4 rounded-2xl border border-border/50 flex flex-col gap-4 hover:border-primary/30 transition-colors">

                                {/* اطلاعات پایه (ویژگی‌ها و کد) */}
                                <div className="flex justify-between items-start">
                                    <div className="flex flex-wrap gap-1.5">
                                        {v.options.length === 0 && <span className="text-xs text-foreground/40 italic">بدون ویژگی خاص</span>}
                                        {v.options.map((vo) => (
                                            <span key={vo.optionId} className="bg-primary/10 text-primary text-[10px] font-bold px-2.5 py-1 rounded-lg border border-primary/20">
                                                {vo.option.attribute.name}: {vo.option.value}
                                            </span>
                                        ))}
                                    </div>
                                    <div className="text-[10px] text-foreground/40 font-mono bg-secondary/10 px-2 py-1 rounded-md">
                                        {v.sku}
                                    </div>
                                </div>

                                {/* فرم ویرایش و حذف در یک ردیف */}
                                <div className="flex items-end justify-between gap-4 mt-2">

                                    {/* فرم ویرایش */}
                                    <form action={updateVariant} className="flex-1 flex flex-wrap items-end gap-3">
                                        <input type="hidden" name="variantId" value={v.id} />

                                        <div className="space-y-1 flex-1 min-w-[120px]">
                                            <label className="text-[10px] font-bold text-foreground/60">قیمت (تومان)</label>
                                            <Input name="price" type="number" defaultValue={v.price} className="h-9 text-xs dir-ltr text-right" required />
                                        </div>

                                        <div className="space-y-1 w-20">
                                            <label className="text-[10px] font-bold text-foreground/60">موجودی</label>
                                            <Input name="stockCount" type="number" defaultValue={v.stockCount} className="h-9 text-xs dir-ltr text-center font-bold" required />
                                        </div>

                                        <div className="space-y-1 w-16">
                                            <label className="text-[10px] font-bold text-red-500/80">تخفیف %</label>
                                            <Input name="discountPercent" type="number" defaultValue={v.discountPercent} min="0" max="100" className="h-9 text-xs dir-ltr text-center text-red-500 font-bold border-red-500/30" />
                                        </div>

                                        <Button type="submit" size="sm" variant="secondary" className="h-9 rounded-xl px-3 gap-1 hover:bg-primary hover:text-white">
                                            <Save className="w-3.5 h-3.5" />
                                            <span className="text-xs">ثبت</span>
                                        </Button>
                                    </form>

                                    {/* فرم حذف */}
                                    <form action={deleteVariant} className="shrink-0">
                                        <input type="hidden" name="variantId" value={v.id} />
                                        <Button
                                            type="submit"
                                            variant="ghost"
                                            size="sm"
                                            className="h-9 w-9 p-0 text-destructive hover:bg-destructive hover:text-white rounded-xl transition-colors"
                                            title="حذف این واریانت"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </form>

                                </div>
                            </div>
                        ))}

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