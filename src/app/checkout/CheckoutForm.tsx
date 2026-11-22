"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/store/useCartStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MapPin, CreditCard, Loader2 } from "lucide-react";

interface CheckoutFormProps {
    user: { id: string; name: string | null; phoneNumber: string; };
    addresses: any[]; // 🔥 لیست آدرس‌ها از سرور پاس داده می‌شود
}

export default function CheckoutForm({ user, addresses }: CheckoutFormProps) {
    const router = useRouter();
    const checkoutAttempt = useRef<{ payload: string; id: string } | null>(null);
    const [isMounted, setIsMounted] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");

    // استیت برای دراپ‌داون آدرس‌ها
    const [selectedAddressId, setSelectedAddressId] = useState(addresses.length > 0 ? "NEW" : "NEW");

    // استیت‌های فرم
    const [name, setName] = useState(user.name || "");
    const [phoneNumber, setPhoneNumber] = useState(user.phoneNumber || "");
    const [province, setProvince] = useState("");
    const [city, setCity] = useState("");
    const [address, setAddress] = useState("");
    const [postalCode, setPostalCode] = useState("");

    const { items, getTotalPrice, getTotalSavings } = useCartStore();

    // 🔥 اگر کاربر از دراپ‌داون آدرسی انتخاب کرد، فرم خودکار پر می‌شود
    const handleAddressSelect = (id: string) => {
        setSelectedAddressId(id);
        if (id === "NEW") {
            // خالی کردن فرم برای آدرس جدید
            setProvince(""); setCity(""); setAddress(""); setPostalCode("");
        } else {
            // پر کردن فرم با آدرس انتخاب شده
            const selected = addresses.find(a => a.id === id);
            if (selected) {
                setName(selected.receiver);
                setPhoneNumber(selected.phone);
                setProvince(selected.province);
                setCity(selected.city);
                setAddress(selected.fullAddress);
                setPostalCode(selected.postalCode);
            }
        }
    };

    // اگر آدرس پیش‌فرض داشت، در همان لود اول فرم را پر کن
    useEffect(() => {
        setIsMounted(true);
        if (useCartStore.getState().items.length === 0) router.push('/');

        const defaultAddress = addresses.find(a => a.isDefault) || addresses[0];
        if (defaultAddress) {
            handleAddressSelect(defaultAddress.id);
        }
    }, [router, addresses]);

    if (!isMounted) return null;

    const totalPrice = getTotalPrice();
    const totalSavings = getTotalSavings();

    const handlePayment = async () => {
        setError("");
        if (!name || !phoneNumber || !province || !city || !address) {
            setError("لطفاً تمام فیلدهای آدرس را پر کنید.");
            return;
        }
        setIsLoading(true);

        try {
            const checkout = {
                items: items.map(({ id, quantity }) => ({ id, quantity })),
                receiver: name, phone: phoneNumber, province, city, address, postalCode,
            };
            const payload = JSON.stringify(checkout);
            if (checkoutAttempt.current?.payload !== payload) {
                checkoutAttempt.current = { payload, id: crypto.randomUUID() };
            }

            const res = await fetch("/api/checkout", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...checkout, requestId: checkoutAttempt.current.id }),
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "خطا در ثبت سفارش");

            // پرتاب به زرین‌پال
            window.location.href = data.paymentUrl;
        } catch (err: any) {
            setError(err.message);
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col lg:flex-row gap-8 items-start">
            <div className="w-full lg:w-2/3 space-y-6">

                {/* 🔥 دراپ‌داون انتخاب آدرس */}
                {addresses.length > 0 && (
                    <div className="bg-primary/5 border border-primary/20 p-6 rounded-3xl space-y-3">
                        <label className="text-sm font-bold text-primary flex items-center gap-2">
                            <MapPin className="w-4 h-4" /> انتخاب از آدرس‌های ذخیره شده:
                        </label>
                        <select
                            value={selectedAddressId}
                            onChange={(e) => handleAddressSelect(e.target.value)}
                            className="w-full h-12 rounded-xl bg-background border border-primary/30 px-4 text-sm font-medium outline-none focus:border-primary"
                        >
                            {addresses.map(a => (
                                <option key={a.id} value={a.id}>
                                    {a.province}، {a.city} - {a.fullAddress.substring(0, 30)}...
                                </option>
                            ))}
                            <option value="NEW">+ ارسال به یک آدرس جدید</option>
                        </select>
                    </div>
                )}

                <div className="bg-card p-6 md:p-8 rounded-3xl border border-border/50 shadow-sm space-y-6">
                    <h1 className="text-xl font-black text-foreground border-b pb-4">مشخصات ارسال</h1>
                    {error && <div className="p-4 rounded-xl text-sm font-bold bg-red-500/10 text-red-500">{error}</div>}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-sm font-bold">نام گیرنده</label>
                            <Input value={name} onChange={(e) => setName(e.target.value)} className="h-12 bg-background" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-bold">موبایل گیرنده</label>
                            <Input value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} dir="ltr" className="h-12 bg-background text-left" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-bold">استان</label>
                            <Input value={province} onChange={(e) => setProvince(e.target.value)} className="h-12 bg-background" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-bold">شهر</label>
                            <Input value={city} onChange={(e) => setCity(e.target.value)} className="h-12 bg-background" />
                        </div>
                        <div className="space-y-2 md:col-span-2">
                            <label className="text-sm font-bold">آدرس دقیق پستی</label>
                            <Input value={address} onChange={(e) => setAddress(e.target.value)} className="h-12 bg-background" />
                        </div>
                        <div className="space-y-2 md:col-span-2">
                            <label className="text-sm font-bold">کد پستی</label>
                            <Input value={postalCode} onChange={(e) => setPostalCode(e.target.value)} dir="ltr" className="h-12 bg-background text-left" />
                        </div>
                    </div>
                </div>
            </div>

            {/* بخش فاکتور و پرداخت */}
            <div className="w-full lg:w-1/3 bg-card p-6 rounded-3xl border border-border/50 shadow-sm sticky top-24">
                <h2 className="text-lg font-black text-foreground mb-6">فاکتور نهایی</h2>
                <div className="space-y-4 mb-6 text-sm">
                    <div className="flex justify-between text-foreground/70">
                        <span>مبلغ کالاها</span>
                        <span>{(totalPrice + totalSavings).toLocaleString("fa-IR")} تومان</span>
                    </div>
                    {totalSavings > 0 && (
                        <div className="flex justify-between text-green-600 font-bold bg-green-500/10 p-2 rounded-xl">
                            <span>سود شما</span>
                            <span>{totalSavings.toLocaleString("fa-IR")} تومان</span>
                        </div>
                    )}
                </div>
                <div className="border-t border-border/50 pt-4 mb-8 flex justify-between items-center">
                    <span className="font-bold">مبلغ پرداخت</span>
                    <span className="text-xl font-black text-primary">{totalPrice.toLocaleString("fa-IR")} <span className="text-sm font-normal">تومان</span></span>
                </div>
                <Button onClick={handlePayment} disabled={isLoading} className="w-full h-14 rounded-2xl bg-[#0891B2] hover:bg-[#0891B2]/90 text-white font-bold text-lg">
                    {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><CreditCard className="w-5 h-5 ml-2" /> پرداخت اینترنتی</>}
                </Button>
            </div>
        </div>
    );
}