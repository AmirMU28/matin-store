import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export default async function AttributesPage() {
    const attributes = await db.attribute.findMany({
        include: { options: true }
    });

    // افزودن ویژگی اصلی (مثلاً: سایز)
    async function addAttribute(formData: FormData) {
        "use server";
        // 🔥 لایه امنیتی نفوذناپذیر (همین ۴ خط)
        const session = await getServerSession(authOptions);
        if (!session?.user || session.user.role !== "ADMIN") {
            throw new Error("دسترسی غیرمجاز! شما ادمین نیستید.");
        }
        const name = formData.get("name") as string;
        await db.attribute.create({ data: { name } });
        revalidatePath("/admin/attributes");
    }

    // حذف ویژگی اصلی (با تمام زیرمجموعه‌ها)
    async function deleteAttribute(formData: FormData) {
        "use server";
        // 🔥 لایه امنیتی نفوذناپذیر (همین ۴ خط)
        const session = await getServerSession(authOptions);
        if (!session?.user || session.user.role !== "ADMIN") {
            throw new Error("دسترسی غیرمجاز! شما ادمین نیستید.");
        }
        const id = formData.get("id") as string;
        await db.attribute.delete({ where: { id } });
        revalidatePath("/admin/attributes");
    }

    // افزودن گزینه زیرمجموعه (مثلاً: دونفره)
    async function addOption(formData: FormData) {
        "use server";
        // 🔥 لایه امنیتی نفوذناپذیر (همین ۴ خط)
        const session = await getServerSession(authOptions);
        if (!session?.user || session.user.role !== "ADMIN") {
            throw new Error("دسترسی غیرمجاز! شما ادمین نیستید.");
        }
        const attributeId = formData.get("attributeId") as string;
        const value = formData.get("value") as string;
        await db.attributeOption.create({ data: { attributeId, value } });
        revalidatePath("/admin/attributes");
    }

    // حذف یک گزینه زیرمجموعه خاص
    async function deleteOption(formData: FormData) {
        "use server";
        // 🔥 لایه امنیتی نفوذناپذیر (همین ۴ خط)
        const session = await getServerSession(authOptions);
        if (!session?.user || session.user.role !== "ADMIN") {
            throw new Error("دسترسی غیرمجاز! شما ادمین نیستید.");
        }
        const id = formData.get("id") as string;
        await db.attributeOption.delete({ where: { id } });
        revalidatePath("/admin/attributes");
    }

    return (
        <div className="space-y-8">
            <h1 className="text-xl font-black text-foreground">مدیریت ویژگی‌های محصولات</h1>

            {/* فرم افزودن ویژگی اصلی */}
            <form action={addAttribute} className="bg-card p-6 rounded-2xl border border-border/50 flex gap-4">
                <Input name="name" placeholder="نام ویژگی جدید (مثلاً: سایز، رنگ...)" required className="h-12" />
                <Button type="submit" className="h-12 px-6"> <Plus className="w-4 h-4 ml-2" /> ایجاد ویژگی</Button>
            </form>

            {/* لیست ویژگی‌ها و گزینه‌ها */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {attributes.map((attr) => (
                    <div key={attr.id} className="bg-card p-6 rounded-3xl border border-border/50 shadow-sm space-y-4">

                        {/* هدر ویژگی و دکمه حذف کل ویژگی */}
                        <div className="flex items-center justify-between border-b border-border/50 pb-3">
                            <h3 className="font-black text-primary text-base">{attr.name}</h3>
                            <form action={deleteAttribute}>
                                <input type="hidden" name="id" value={attr.id} />
                                <Button variant="ghost" size="sm" type="submit" className="text-destructive hover:bg-destructive/10 h-8 px-2">
                                    <Trash2 className="w-4 h-4 ml-1" />
                                    <span className="text-xs">حذف کل ویژگی</span>
                                </Button>
                            </form>
                        </div>

                        {/* لیست مقادیر زیرمجموعه با قابلیت حذف هرکدام */}
                        <div className="flex flex-wrap gap-2">
                            {attr.options.map((opt) => (
                                <div key={opt.id} className="flex items-center gap-1 bg-secondary/10 text-secondary px-3 py-1.5 rounded-xl text-xs font-bold group">
                                    <span>{opt.value}</span>
                                    <form action={deleteOption} className="inline-flex items-center">
                                        <input type="hidden" name="id" value={opt.id} />
                                        <button type="submit" className="text-destructive/70 hover:text-destructive mr-1 transition-colors">
                                            <Trash2 className="w-3 h-3" />
                                        </button>
                                    </form>
                                </div>
                            ))}
                            {attr.options.length === 0 && (
                                <p className="text-xs text-foreground/40 italic">هنوز مقداری برای این ویژگی ثبت نشده است.</p>
                            )}
                        </div>

                        {/* فرم افزودن مقدار جدید به این ویژگی */}
                        <form action={addOption} className="flex gap-2 pt-2 border-t border-border/30">
                            <input type="hidden" name="attributeId" value={attr.id} />
                            <Input name="value" placeholder="افزودن مقدار جدید (مثلاً: تک‌نفره)..." className="h-10 text-xs bg-background" required />
                            <Button size="sm" type="submit" className="h-10 px-4">
                                <Plus className="w-4 h-4" />
                            </Button>
                        </form>
                    </div>
                ))}
            </div>
        </div>
    );
}