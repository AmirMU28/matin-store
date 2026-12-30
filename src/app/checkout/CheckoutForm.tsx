"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { cartSignature, paidCartKey, useCartStore } from "@/store/useCartStore";
import type { Address } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MapPin, CreditCard, Loader2 } from "lucide-react";

interface CheckoutFormProps {
    user: { id: string; name: string | null; phoneNumber: string; };
    addresses: Address[];
}

export default function CheckoutForm({ user, addresses }: CheckoutFormProps) {
    const router = useRouter();
    const checkoutAttempt = useRef<{ payload: string; id: string } | null>(null);
    const initialAddress = addresses.find(({ isDefault }) => isDefault) ?? addresses[0];
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const [revisedQuote, setRevisedQuote] = useState<{ cart: string; total: number }>();

    const [selectedAddressId, setSelectedAddressId] = useState(initialAddress?.id ?? "NEW");
    const [name, setName] = useState(initialAddress?.receiver ?? user.name ?? "");
    const [phoneNumber, setPhoneNumber] = useState(initialAddress?.phone ?? user.phoneNumber);
    const [province, setProvince] = useState(initialAddress?.province ?? "");
    const [city, setCity] = useState(initialAddress?.city ?? "");
    const [address, setAddress] = useState(initialAddress?.fullAddress ?? "");
    const [postalCode, setPostalCode] = useState(initialAddress?.postalCode ?? "");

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

    useEffect(() => {
        if (useCartStore.getState().items.length === 0) router.replace("/cart");
    }, [router]);

    if (!items.length) return null;

    const signature = cartSignature(items);
    const quoteChanged = revisedQuote?.cart === signature;
    const totalPrice = quoteChanged ? revisedQuote.total : getTotalPrice();
    const totalSavings = quoteChanged ? 0 : getTotalSavings();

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
                receiver: name, phone: phoneNumber, province, city, address, postalCode, expectedTotal: totalPrice,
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
            if (!res.ok) {
                if (Number.isSafeInteger(data.revisedTotal) && data.revisedTotal > 0) setRevisedQuote({ cart: signature, total: data.revisedTotal });
                if (data.retry === true) checkoutAttempt.current = null;
                throw new Error(data.error || "خطا در ثبت سفارش");
            }

            if (typeof data.paymentUrl !== "string" || typeof data.orderId !== "string") throw new Error("پیوند پرداخت در دسترس نیست.");
            try {
                sessionStorage.setItem(paidCartKey, JSON.stringify([data.orderId, signature]));
            } catch {
                // The purchase can continue when browser storage is unavailable.
            }
            window.location.assign(data.paymentUrl);
        } catch (err) {
            setError(err instanceof Error ? err.message : "ارتباط با فروشگاه برقرار نشد.");
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col lg:flex-row gap-8 items-start">
            <div className="w-full lg:w-2/3 space-y-6">

                {/* 🔥 دراپ‌داون انتخاب آدرس */}
                {addresses.length > 0 && (
                    <div className="bg-primary/5 border border-primary/20 p-6 rounded-3xl space-y-3">
                        <label htmlFor="checkout-address-book" className="text-sm font-bold text-primary flex items-center gap-2">
                            <MapPin className="w-4 h-4" /> انتخاب از آدرس‌های ذخیره شده:
                        </label>
                        <select
                            id="checkout-address-book"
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

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label htmlFor="checkout-name" className="text-sm font-bold">نام گیرنده</label>
                            <Input id="checkout-name" autoComplete="shipping name" value={name} onChange={(e) => setName(e.target.value)} className="h-12 bg-background" />
                        </div>
                        <div className="space-y-2">
                            <label htmlFor="checkout-phone" className="text-sm font-bold">موبایل گیرنده</label>
                            <Input id="checkout-phone" type="tel" autoComplete="shipping tel" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} dir="ltr" className="h-12 bg-background text-left" />
                        </div>
                        <div className="space-y-2">
                            <label htmlFor="checkout-province" className="text-sm font-bold">استان</label>
                            <Input id="checkout-province" autoComplete="shipping address-level1" value={province} onChange={(e) => setProvince(e.target.value)} className="h-12 bg-background" />
                        </div>
                        <div className="space-y-2">
                            <label htmlFor="checkout-city" className="text-sm font-bold">شهر</label>
                            <Input id="checkout-city" autoComplete="shipping address-level2" value={city} onChange={(e) => setCity(e.target.value)} className="h-12 bg-background" />
                        </div>
                        <div className="space-y-2 md:col-span-2">
                            <label htmlFor="checkout-address" className="text-sm font-bold">آدرس دقیق پستی</label>
                            <Input id="checkout-address" autoComplete="shipping street-address" value={address} onChange={(e) => setAddress(e.target.value)} className="h-12 bg-background" />
                        </div>
                        <div className="space-y-2 md:col-span-2">
                            <label htmlFor="checkout-postal" className="text-sm font-bold">کد پستی</label>
                            <Input id="checkout-postal" autoComplete="shipping postal-code" inputMode="numeric" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} dir="ltr" className="h-12 bg-background text-left" />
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
                {error && <div role="alert" className="mb-4 p-4 rounded-xl text-sm leading-7 font-bold bg-red-500/10 text-red-600">
                    {error}
                    <div className="flex flex-wrap gap-4 mt-2 text-foreground font-medium underline">
                        <Link href="/cart" prefetch={false}>ویرایش سبد خرید</Link>
                        <Link href="/dashboard/orders" prefetch={false}>پیگیری سفارش‌ها</Link>
                    </div>
                </div>}
                <Button onClick={handlePayment} disabled={isLoading} className="w-full h-14 rounded-2xl bg-[#0891B2] hover:bg-[#0891B2]/90 text-white font-bold text-lg">
                    {isLoading ? <><Loader2 className="w-5 h-5 animate-spin" /> در حال آماده‌سازی</>
                        : <><CreditCard className="w-5 h-5 ml-2" />{quoteChanged ? "تأیید مبلغ جدید و پرداخت" : "پرداخت اینترنتی"}</>}
                </Button>
            </div>
        </div>
    );
}
