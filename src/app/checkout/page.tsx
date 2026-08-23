import CheckoutForm from "./CheckoutForm";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { ShoppingBag } from "lucide-react";

export default async function CheckoutPage() {
    // ۱. بررسی لاگین بودن
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        redirect("/login?callbackUrl=/checkout");
    }

    const dbUser = await db.user.findUnique({
        where: { id: session.user.id }
    });

    if (!dbUser) redirect("/");

    // ۲. 🔥 استخراج تمام آدرس‌های ذخیره شده این کاربر از جدول جدید
    const userAddresses = await db.address.findMany({
        where: { userId: session.user.id },
        orderBy: { isDefault: 'desc' } // آدرس پیش‌فرض اول می‌آید
    });

    // ۳. آماده‌سازی دیتای کاربر
    const userData = {
        id: dbUser.id,
        name: dbUser.name,
        phoneNumber: dbUser.phoneNumber,
    };

    return (
        <div className="container mx-auto px-4 py-8 md:py-12 max-w-6xl">
            <div className="flex items-center gap-3 mb-8">
                <ShoppingBag className="w-8 h-8 text-primary" />
                <h1 className="text-2xl md:text-3xl font-black text-foreground">تکمیل سفارش</h1>
            </div>

            {/* پاس دادن آدرس‌ها به فرم کلاینت (دراپ‌داون در اینجا ساخته می‌شود) */}
            <CheckoutForm user={userData} addresses={userAddresses} />
        </div>
    );
}