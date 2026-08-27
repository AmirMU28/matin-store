import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route"; // ⚠️ نکته: این مسیر را با توجه به جایگاه فایل authOptions خودت چک کن
import { redirect } from "next/navigation";
// چون فایل ProfileForm یک پوشه عقب‌تر (در داشبورد) است، با ../ ایمپورتش می‌کنیم
import ProfileForm from "../ProfileForm";

export const metadata = {
    title: "ویرایش پروفایل | داشبورد کاربری",
};

export default async function ProfilePage() {
    // ۱. گرفتن اطلاعات کاربری که الان لاگین کرده است
    const session = await getServerSession(authOptions);

    // ۲. اگر کاربر لاگین نبود، او را به زور به صفحه لاگین می‌فرستیم (محافظت از مسیر)
    if (!session || !session.user) {
        redirect("/login");
    }

    // ۳. آماده کردن دیتای کاربر دقیقاً با همان ساختاری که کامپوننت ProfileForm تو نیاز دارد
    const userData = {
        name: session.user.name || null,
    };

    return (
        <div className="max-w-4xl mx-auto p-4 md:p-6">
            <h1 className="text-2xl font-bold text-foreground mb-6">تنظیمات حساب کاربری</h1>

            <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm">
                {/* پاس دادن دیتا به کدی که خودت نوشته بودی */}
                <ProfileForm user={userData} />
            </div>
        </div>
    );
}