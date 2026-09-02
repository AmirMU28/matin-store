import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Package, Upload, DollarSign, Layers, FileText, Percent } from "lucide-react";
import RichTextEditor from "@/components/admin/RichTextEditor";
import { headers } from "next/headers";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

export default async function NewProductPage() {
    // گرفتن دسته‌بندی‌ها برای نمایش در دراپ‌داون
    const categories = await db.category.findMany({
        orderBy: { name: "asc" }
    });


    // ... (درون تابع NewProductPage)
    const attributes = await db.attribute.findMany({ include: { options: true } });

    // ... (در داخل JSX فرم، قبل از دکمه ثبت اضافه کن)
    <div className="space-y-4 pt-4 border-t border-border/50">
        <label className="text-xs font-bold text-foreground/70">ویژگی‌های محصول (تیک بزنید)</label>
        <div className="grid grid-cols-2 gap-4">
            {attributes.map((attr) => (
                <div key={attr.id} className="bg-background p-4 rounded-xl border border-border/50">
                    <p className="text-xs font-bold mb-2 text-primary">{attr.name}</p>
                    {attr.options.map((opt) => (
                        <label key={opt.id} className="flex items-center gap-2 text-xs py-1 cursor-pointer">
                            <input type="checkbox" name="options" value={opt.id} className="accent-primary" />
                            {opt.value}
                        </label>
                    ))}
                </div>
            ))}
        </div>
    </div>

    // سرور اکشن برای ثبت محصول جدید
    async function createProduct(formData: FormData) {
        "use server";
        // 🔥 لایه امنیتی نفوذناپذیر (همین ۴ خط)
        const session = await getServerSession(authOptions);
        if (!session?.user || session.user.role !== "ADMIN") {
            throw new Error("دسترسی غیرمجاز! شما ادمین نیستید.");
        }

        const name = formData.get("name") as string;
        const description = formData.get("description") as string;
        const basePrice = parseInt(formData.get("basePrice") as string) || 0;
        const stock = parseInt(formData.get("stock") as string) || 0;
        const categoryId = formData.get("categoryId") as string;

        // 🔥 این خط دقیقاً باید اینجا باشد (داخل تابع)
        const discountPercent = parseInt(formData.get("discountPercent") as string) || 0;

        const imageFile = formData.get("image") as File;
        const slug = name.replace(/\s+/g, '-').toLowerCase() + "-" + Math.floor(Math.random() * 1000);
        let imageUrl = "/images/matin-logo.png";

        if (imageFile && imageFile.size > 0) {
            // ۱. تبدیل فایل به بایت
            const bytes = await imageFile.arrayBuffer();
            const buffer = Buffer.from(bytes);

            // ۲. ساخت اسم یکتا برای جلوگیری از تداخل اسم‌ها
            const safeFilename = imageFile.name.replace(/\s+/g, '-');
            const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1E9);
            const finalFilename = `${uniqueSuffix}-${safeFilename}`;

            // ۳. مسیردهی پوشه آپلود و ساخت آن در صورت عدم وجود
            const uploadDir = path.join(process.cwd(), "public/uploads");
            await mkdir(uploadDir, { recursive: true });

            // ۴. ذخیره مستقیم و بی‌دردسر روی هارد سرور (خداحافظ fetch!)
            await writeFile(path.join(uploadDir, finalFilename), buffer);
            imageUrl = `/uploads/${finalFilename}`;
        }

        const newProduct = await db.product.create({
            data: {
                name,
                slug,
                description,
                basePrice,
                stock,
                categoryId,
                discountPercent, // 🔥 اینجا هم به دیتابیس پاس داده می‌شود
                images: {
                    create: { url: imageUrl, isMain: true }
                }
            }
        });

        revalidatePath("/admin/products");
        redirect(`/admin/products/${newProduct.id}/variants`);
    }

    return (
        <div className="max-w-3xl mx-auto space-y-8">
            <div>
                <h1 className="text-2xl font-black text-foreground">افزودن محصول جدید</h1>
                <p className="text-xs text-foreground/50 mt-1">مشخصات، قیمت و تصویر محصول جدید را وارد کنید</p>
            </div>

            <form action={createProduct} className="bg-card p-6 md:p-8 rounded-3xl border border-border/50 shadow-sm space-y-6">

                {/* نام محصول */}
                <div className="space-y-2">
                    <label className="text-xs font-bold text-foreground/70 flex items-center gap-2">
                        <Package className="w-4 h-4 text-primary" /> نام محصول
                    </label>
                    <Input name="name" placeholder="مثلاً: روتختی دو نفره طرح کلاسیک" required className="h-12 bg-background" />
                </div>

                {/* دسته‌بندی و قیمت */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <label className="text-xs font-bold text-foreground/70 flex items-center gap-2">
                            <Layers className="w-4 h-4 text-primary" /> دسته‌بندی
                        </label>
                        <select name="categoryId" required className="w-full h-12 rounded-2xl bg-background border border-border/50 px-4 text-sm font-medium outline-none focus:border-primary">
                            <option value="">انتخاب دسته‌بندی...</option>
                            {categories.map((cat) => (
                                <option key={cat.id} value={cat.id}>{cat.name}</option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-2">
                        <label className="text-xs font-bold text-foreground/70 flex items-center gap-2">
                            <DollarSign className="w-4 h-4 text-primary" /> قیمت پایه (تومان)
                        </label>
                        <Input name="basePrice" type="number" placeholder="مثلاً: 1250000" required className="h-12 bg-background dir-ltr text-right" />
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs font-bold text-foreground/70 flex items-center gap-2">
                            <Percent className="w-4 h-4 text-primary" /> درصد تخفیف (۰ تا ۱۰۰)
                        </label>
                        {/* اینجا چون محصول جدید است، فقط عدد 0 را به عنوان پیش‌فرض می‌گذاریم */}
                        <Input name="discountPercent" type="number" min="0" max="100" defaultValue={0} required className="h-12 bg-background dir-ltr text-right" />
                    </div>
                </div>

                {/* موجودی انبار */}
                <div className="space-y-2">
                    <label className="text-xs font-bold text-foreground/70">موجودی اولیه انبار (عدد)</label>
                    <Input name="stock" type="number" defaultValue="10" required className="h-12 bg-background dir-ltr text-right" />
                </div>

                {/* توضیحات محصول */}
                <div className="space-y-2">
                    <label className="text-xs font-bold text-foreground/70 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-primary" /> توضیحات کامل محصول
                    </label>
                    <RichTextEditor
                        name="description"
                        defaultValue=""
                    />
                </div>

                {/* آپلود عکس */}
                <div className="space-y-2">
                    <label className="text-xs font-bold text-foreground/70 flex items-center gap-2">
                        <Upload className="w-4 h-4 text-primary" /> تصویر اصلی محصول
                    </label>
                    <Input name="image" type="file" accept="image/*" className="h-14 file:mt-2 file:bg-primary/10 file:text-primary file:border-0 file:rounded-xl file:px-4 file:py-1 text-xs bg-background cursor-pointer" />
                </div>

                {/* دکمه ثبت */}
                <div className="pt-4 border-t border-border/50 flex justify-end">
                    <Button type="submit" className="h-12 px-8 rounded-2xl font-bold">
                        ثبت و ذخیره محصول
                    </Button>
                </div>

            </form>
        </div>
    );
}