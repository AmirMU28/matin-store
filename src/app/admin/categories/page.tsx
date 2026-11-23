import { db } from "@/lib/db";
import { revalidatePath, updateTag } from "next/cache";
import { storefrontCategoryTag } from "@/lib/storefront-cache-tags";
import { Plus, Trash2, Tag, Edit2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";


export default async function CategoriesPage() {
    const categories = await db.category.findMany({ orderBy: { name: "asc" } });

    // اکشن افزودن
    async function addCategory(formData: FormData) {
        "use server";
        // 🔥 لایه امنیتی نفوذناپذیر (همین ۴ خط)
        const session = await getServerSession(authOptions);
        if (!session?.user || session.user.role !== "ADMIN") {
            throw new Error("دسترسی غیرمجاز! شما ادمین نیستید.");
        }

        const name = formData.get("name") as string;
        const slug = name.replace(/\s+/g, '-').toLowerCase();
        await db.category.create({ data: { name, slug } });
        updateTag(storefrontCategoryTag);
        revalidatePath("/admin/categories");
    }

    // اکشن حذف
    async function deleteCategory(formData: FormData) {
        "use server";
        // 🔥 لایه امنیتی نفوذناپذیر (همین ۴ خط)
        const session = await getServerSession(authOptions);
        if (!session?.user || session.user.role !== "ADMIN") {
            throw new Error("دسترسی غیرمجاز! شما ادمین نیستید.");
        }
        const id = formData.get("id") as string;
        await db.category.delete({ where: { id } });
        updateTag(storefrontCategoryTag);
        revalidatePath("/admin/categories");
    }

    // اکشن ویرایش
    async function updateCategory(formData: FormData) {
        "use server";
        // 🔥 لایه امنیتی نفوذناپذیر (همین ۴ خط)
        const session = await getServerSession(authOptions);
        if (!session?.user || session.user.role !== "ADMIN") {
            throw new Error("دسترسی غیرمجاز! شما ادمین نیستید.");
        }
        const id = formData.get("id") as string;
        const name = formData.get("name") as string;
        await db.category.update({ where: { id }, data: { name } });
        updateTag(storefrontCategoryTag);
        revalidatePath("/admin/categories");
    }

    return (
        <div className="space-y-8">
            <h1 className="text-xl font-black text-foreground">مدیریت دسته‌بندی‌ها</h1>

            <form action={addCategory} className="bg-card p-6 rounded-2xl border border-border/50 flex gap-4">
                <Input name="name" placeholder="نام دسته‌بندی جدید" required className="h-12" />
                <Button type="submit" className="h-12 px-6"> <Plus className="w-4 h-4 ml-2" /> افزودن</Button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {categories.map((cat) => (
                    <div key={cat.id} className="bg-card p-4 rounded-2xl border border-border/50 flex items-center justify-between group">

                        {/* فرم ویرایش */}
                        <form action={updateCategory} className="flex items-center gap-2 flex-1">
                            <input type="hidden" name="id" value={cat.id} />
                            <input
                                name="name"
                                defaultValue={cat.name}
                                className="bg-transparent font-bold text-sm outline-none border-b border-transparent focus:border-primary w-full"
                            />
                            <Button variant="ghost" size="sm" type="submit" className="text-accent">
                                <Check className="w-4 h-4" />
                            </Button>
                        </form>

                        {/* فرم حذف */}
                        <form action={deleteCategory}>
                            <input type="hidden" name="id" value={cat.id} />
                            <Button variant="ghost" size="sm" type="submit" className="text-destructive hover:bg-destructive/10">
                                <Trash2 className="w-4 h-4" />
                            </Button>
                        </form>
                    </div>
                ))}
            </div>
        </div>
    );
}
