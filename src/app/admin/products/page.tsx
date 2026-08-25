import { db } from "@/lib/db";
import Link from "next/link";
import { Plus, Package, Trash2, Edit, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export default async function ProductsAdminPage() {
    const products = await db.product.findMany({
        where: { isArchived: false },
        include: {
            category: true,
            images: true,
            variants: true
        },
        orderBy: { createdAt: "desc" }
    });

    async function deleteProduct(formData: FormData) {
        "use server";

        const session = await getServerSession(authOptions);
        if (!session?.user || session.user.role !== "ADMIN") {
            throw new Error("دسترسی غیرمجاز! شما ادمین نیستید.");
        }

        const id = formData.get("id") as string;
        if (!id) return;

        // 🔥 سپر دفاعی جدید: اول چک کن محصول اصلاً در دیتابیس هست یا نه!
        const existingProduct = await db.product.findUnique({ where: { id } });
        if (!existingProduct) {
            console.warn("محصول قبلاً حذف شده یا وجود ندارد.");
            return; // بدون ارور دادن از تابع خارج می‌شویم
        }
        try {
            const variants = await db.variant.findMany({
                where: { productId: id }
            });
            const variantIds = variants.map(v => v.id);

            let hasOrders = false;

            // بررسی می‌کنیم آیا در فاکتوری ثبت شده یا نه
            if (variantIds.length > 0) {
                const existingOrder = await db.orderItem.findFirst({
                    where: { variantId: { in: variantIds } }
                });
                if (existingOrder) hasOrders = true;
            }

            if (hasOrders) {
                // 🔥 حالت اول (Soft Delete): محصول فروخته شده، پس فقط بایگانی می‌شود
                await db.product.update({
                    where: { id, isArchived: false },
                    data: { isArchived: true }
                });
            } else {
                // 🔥 حالت دوم (Hard Delete): محصول تاحالا فروخته نشده، پس کلاً نابودش می‌کنیم
                if (variantIds.length > 0) {
                    await db.variant.deleteMany({ where: { productId: id } });
                }
                await db.product.delete({ where: { id } });
            }

            revalidatePath("/admin/products");

        } catch (error) {
            console.error("خطای حذف محصول:", error);
            throw error;
        }
    }
    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-xl font-black text-foreground">مدیریت محصولات</h1>
                    <p className="text-xs text-foreground/50 mt-1">افزودن، ویرایش و کنترل موجودی محصولات فروشگاه</p>
                </div>
                <Link href="/admin/products/new">
                    <Button className="h-12 px-6 rounded-2xl">
                        <Plus className="w-4 h-4 ml-2" /> افزودن محصول جدید
                    </Button>
                </Link>
            </div>

            <div className="grid grid-cols-1 gap-4">
                {products.map((product) => {
                    const mainImage = product.images[0]?.url || "/images/matin-logo.png";
                    return (
                        <div key={product.id} className="bg-card p-4 rounded-3xl border border-border/50 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                                <div className="w-16 h-16 rounded-2xl overflow-hidden bg-secondary/10 shrink-0 border border-border/50">
                                    <img src={mainImage} alt={product.name} className="w-full h-full object-cover" />
                                </div>
                                <div className="space-y-1">
                                    <h3 className="font-black text-foreground text-base">{product.name}</h3>
                                    <div className="flex items-center gap-2 text-xs text-foreground/60">
                                        <span className="bg-primary/10 text-primary font-bold px-2 py-0.5 rounded-full">
                                            {product.category.name}
                                        </span>
                                        <span>قیمت پایه: {product.basePrice.toLocaleString("fa-IR")} تومان</span>
                                        <span>تعداد واریانت‌ها: {product.variants.length} عدد</span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 border-t md:border-none border-border/50 pt-3 md:pt-0 justify-end">
                                {/* دکمه مدیریت واریانت‌ها */}
                                <Link href={`/admin/products/${product.id}/variants`}>
                                    <Button variant="outline" size="sm" className="rounded-xl h-10 px-4 text-xs font-bold">
                                        <Layers className="w-4 h-4 ml-1 text-primary" /> واریانت‌ها
                                    </Button>
                                </Link>

                                {/* دکمه ویرایش اطلاعات پایه */}
                                <Link href={`/admin/products/${product.id}/edit`}>
                                    <Button variant="outline" size="sm" className="rounded-xl h-10 px-4 text-xs font-bold">
                                        <Edit className="w-4 h-4 ml-1 text-secondary" /> ویرایش
                                    </Button>
                                </Link>

                                {/* دکمه حذف */}
                                <form action={deleteProduct}>
                                    <input type="hidden" name="id" value={product.id} />
                                    <Button variant="ghost" size="sm" type="submit" className="text-destructive hover:bg-destructive/10 rounded-xl h-10 px-3">
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                </form>
                            </div>
                        </div>
                    );
                })}

                {products.length === 0 && (
                    <div className="bg-card p-12 rounded-3xl border border-dashed border-border/80 text-center space-y-3">
                        <Package className="w-12 h-12 text-foreground/20 mx-auto" />
                        <p className="text-sm font-bold text-foreground/60">هنوز هیچ محصولی ثبت نشده است.</p>
                        <Link href="/admin/products/new">
                            <Button variant="outline" size="sm" className="mt-2">اولین محصول را بسازید</Button>
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
}