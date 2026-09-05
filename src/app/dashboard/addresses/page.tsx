import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import Link from "next/link";
import { MapPin, Plus, Edit, Trash2, CheckCircle2 } from "lucide-react";
import DeleteAddressButton from "./DeleteAddressButton"; // در قدم بعدی می‌سازیم

export default async function AddressesPage() {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) redirect("/");

    const addresses = await db.address.findMany({
        where: { userId: session.user.id },
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }]
    });

    return (
        <div className="max-w-4xl mx-auto space-y-6">

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-primary/10 text-primary rounded-2xl flex items-center justify-center">
                        <MapPin className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-black text-foreground">آدرس‌های من</h1>
                        <p className="text-sm text-foreground/50 mt-1">مدیریت آدرس‌های ارسال سفارش</p>
                    </div>
                </div>
                <Link
                    href="/dashboard/addresses/new"
                    className="flex items-center justify-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-xl font-bold hover:opacity-90 transition-opacity"
                >
                    <Plus className="w-5 h-5" /> افزودن آدرس جدید
                </Link>
            </div>

            {addresses.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 bg-card border border-dashed border-border/80 rounded-3xl text-center">
                    <MapPin className="w-12 h-12 text-foreground/30 mb-4" />
                    <p className="font-bold text-foreground">هنوز آدرسی ثبت نکرده‌اید.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {addresses.map((addr) => (
                        <div key={addr.id} className={`bg-card border rounded-2xl p-5 relative transition-transform ${addr.isDefault ? 'border-primary shadow-sm' : 'border-border/50 hover:border-primary/50'}`}>

                            {addr.isDefault && (
                                <span className="absolute top-4 left-4 flex items-center gap-1 text-[10px] font-bold bg-primary/10 text-primary px-2 py-1 rounded-md">
                                    <CheckCircle2 className="w-3 h-3" /> پیش‌فرض
                                </span>
                            )}

                            <h3 className="font-bold text-base mb-3 pb-3 border-b border-border/50">{addr.province}، {addr.city}</h3>
                            <p className="text-sm text-foreground/70 leading-relaxed mb-4 min-h-[60px]">
                                {addr.fullAddress}
                            </p>

                            <div className="space-y-2 text-xs text-foreground/60 mb-6">
                                <p>گیرنده: <strong className="text-foreground">{addr.receiver}</strong></p>
                                <p>موبایل: <strong className="text-foreground dir-ltr inline-block">{addr.phone}</strong></p>
                                <p>کد پستی: <strong className="text-foreground dir-ltr inline-block">{addr.postalCode}</strong></p>
                            </div>

                            <div className="flex items-center gap-2 pt-4 border-t border-border/50">
                                <Link
                                    href={`/dashboard/addresses/edit/${addr.id}`}
                                    className="flex-1 flex items-center justify-center gap-2 h-10 rounded-xl bg-secondary/10 text-foreground font-medium hover:bg-secondary/20 transition-colors text-sm"
                                >
                                    <Edit className="w-4 h-4" /> ویرایش
                                </Link>
                                <DeleteAddressButton addressId={addr.id} />
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}