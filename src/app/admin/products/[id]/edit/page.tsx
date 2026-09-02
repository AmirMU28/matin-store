import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Package, DollarSign, Layers, FileText, ArrowRight, Image as ImageIcon, Trash2, Upload, Percent } from "lucide-react";
import Link from "next/link";
import RichTextEditor from "@/components/admin/RichTextEditor";
import { headers } from "next/headers";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

type Props = { params: Promise<{ id: string }> };

export default async function EditProductPage({ params }: Props) {
    const resolvedParams = await params;
    const productId = resolvedParams.id;

    const product = await db.product.findUnique({
        where: { id: productId, isArchived: false, },
        include: { images: true }
    });

    if (!product) redirect("/admin/products");

    const categories = await db.category.findMany({ orderBy: { name: "asc" } });

    // اکشن ویرایش مشخصات پایه
    async function updateProduct(formData: FormData) {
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

        // 🔥 دریافت درصد تخفیف از فرم
        const discountPercent = parseInt(formData.get("discountPercent") as string) || 0;

        await db.product.update({
            where: { id: productId },
            data: {
                name,
                description,
                basePrice,
                stock,
                categoryId,
                discountPercent // 🔥 ارسال به دیتابیس
            }
        });
        revalidatePath(`/admin/products/${productId}/edit`);
    }

    // اکشن حذف عکس
    async function deleteImage(formData: FormData) {
        "use server";
        // 🔥 لایه امنیتی نفوذناپذیر (همین ۴ خط)
        const session = await getServerSession(authOptions);
        if (!session?.user || session.user.role !== "ADMIN") {
            throw new Error("دسترسی غیرمجاز! شما ادمین نیستید.");
        }
        const imageId = formData.get("imageId") as string;
        await db.productImage.delete({ where: { id: imageId } });
        revalidatePath(`/admin/products/${productId}/edit`);
    }

    // اکشن افزودن عکس جدید
    async function addImage(formData: FormData) {
        "use server";

        // ۱. تایید هویت
        const session = await getServerSession(authOptions);
        if (!session?.user || session.user.role !== "ADMIN") {
            throw new Error("دسترسی غیرمجاز!");
        }

        const imageFile = formData.get("image") as File;
        if (imageFile && imageFile.size > 0) {

            // ۲. تبدیل فایل به بایت برای ذخیره مستقیم
            const bytes = await imageFile.arrayBuffer();
            const buffer = Buffer.from(bytes);

            // ۳. ساخت اسم یکتا و مسیر
            const safeFilename = imageFile.name.replace(/\s+/g, '-');
            const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1E9);
            const finalFilename = `${uniqueSuffix}-${safeFilename}`;

            const uploadDir = path.join(process.cwd(), "public/uploads");
            await mkdir(uploadDir, { recursive: true });

            // ۴. ذخیره مستقیم روی هاردِ سرور (بدون نیاز به fetch)
            await writeFile(path.join(uploadDir, finalFilename), buffer);
            const safeUrl = `/uploads/${finalFilename}`;

            // ۵. ثبت در دیتابیس
            await db.productImage.create({
                data: {
                    url: safeUrl,
                    isMain: true, // اگر شرط خاصی برای isMain داشتی اینجا بنویس
                    productId
                }
            });

            // ۶. رفرش کردن صفحه برای نمایش عکس جدید
            revalidatePath(`/admin/products/${productId}/edit`);
        }
    }


    return (
        <div className="max-w-4xl mx-auto space-y-8 px-4 sm:px-6 py-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-black text-foreground">ویرایش محصول و تصاویر</h1>
                </div>
                <Link href="/admin/products">
                    <Button variant="outline" size="sm" className="rounded-xl gap-2"><ArrowRight className="w-4 h-4" /> بازگشت</Button>
                </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* ستون راست: ویرایش مشخصات */}
                <form action={updateProduct} className="lg:col-span-2 bg-card p-6 md:p-8 rounded-3xl border border-border/50 shadow-sm space-y-6">
                    <h2 className="font-black text-lg border-b pb-2">اطلاعات پایه</h2>
                    <Input name="name" defaultValue={product.name} required className="h-12" placeholder="نام محصول" />

                    <div className="grid grid-cols-2 gap-4">
                        <select name="categoryId" defaultValue={product.categoryId} required className="w-full h-12 rounded-2xl bg-background border border-border/50 px-4 text-sm font-medium outline-none focus:border-primary">
                            {categories.map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                        </select>
                        <Input name="basePrice" type="number" defaultValue={product.basePrice} required className="h-12 dir-ltr text-right" placeholder="قیمت پایه" />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <Input name="stock" type="number" defaultValue={product.stock} required className="h-12 dir-ltr text-right" placeholder="موجودی" />

                        {/* 🔥 باکس تخفیف با دقت داخل تگ فرم قرار گرفت */}
                        <div className="relative">
                            <Percent className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" />
                            <Input
                                name="discountPercent"
                                type="number"
                                min="0"
                                max="100"
                                defaultValue={product.discountPercent || 0}
                                className="h-12 bg-background dir-ltr text-right pl-3 pr-9"
                                placeholder="درصد تخفیف"
                            />
                        </div>
                    </div>

                    <div className="w-full rounded-2xl bg-background border border-border/50 p-4 text-sm outline-none focus:border-primary resize-none">
                        <RichTextEditor
                            name="description"
                            defaultValue={product.description || ""}
                        />
                    </div>

                    <div className="pt-4 border-t flex flex-col-reverse sm:flex-row items-center justify-between gap-4">
                        <Link href={`/admin/products/${product.id}/variants`} className="w-full sm:w-auto">
                            <Button type="button" variant="secondary" className="w-full sm:w-auto rounded-2xl h-12 px-8 text-xs font-bold">
                                مدیریت واریانت‌ها
                            </Button>
                        </Link>
                        <Button type="submit" className="w-full sm:w-auto h-12 px-8 rounded-2xl font-bold shadow-lg shadow-primary/20">
                            ذخیره مشخصات
                        </Button>
                    </div>
                </form>

                {/* ستون چپ: گالری تصاویر */}
                <div className="space-y-6">
                    <div className="bg-card p-6 rounded-3xl border border-border/50 shadow-sm space-y-4">
                        <div className="flex items-center gap-2 border-b pb-2">
                            <ImageIcon className="w-5 h-5 text-primary" />
                            <h2 className="font-black text-lg">گالری تصاویر</h2>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            {product.images.map((img) => (
                                <div key={img.id} className="relative group rounded-xl overflow-hidden border border-border/50 aspect-square bg-secondary/10">
                                    <img src={img.url} alt="product" className="w-full h-full object-cover" />
                                    <form action={deleteImage} className="absolute inset-0 bg-black/30 sm:bg-black/50 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                        <input type="hidden" name="imageId" value={img.id} />
                                        <button type="submit" className="bg-destructive text-white p-2.5 rounded-full hover:scale-110 transition-transform shadow-lg">
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </form>
                                </div>
                            ))}
                        </div>

                        <form action={addImage} className="pt-4 border-t space-y-3">
                            <Input name="image" type="file" accept="image/*" required className="text-xs file:bg-primary/10 file:text-primary file:rounded-lg file:border-0 file:px-3 file:py-1" />
                            <Button type="submit" variant="outline" className="w-full h-10 rounded-xl text-xs font-bold">
                                <Upload className="w-4 h-4 ml-2" /> افزودن عکس جدید
                            </Button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}