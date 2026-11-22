import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import AdminFeedback from "@/components/admin/AdminFeedback";
import AdminNav from "@/components/admin/AdminNav";
import { authOptions } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
    const session = await getServerSession(authOptions);
    if (session?.user?.role !== "ADMIN") redirect("/");

    return (
        <div className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
            <div className="mb-4 flex items-center justify-between gap-3 border-b border-border pb-4">
                <span className="text-lg font-black">مدیریت متین هوم</span>
                <span className="text-sm text-foreground/65">{session.user.name || "مدیر فروشگاه"}</span>
            </div>
            <div className="grid gap-5 lg:grid-cols-[13rem_minmax(0,1fr)] lg:items-start">
                <AdminNav />
                <div className="min-w-0"><AdminFeedback />{children}</div>
            </div>
        </div>
    );
}
