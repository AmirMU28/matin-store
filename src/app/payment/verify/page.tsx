"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { CheckCircle2, XCircle, Loader2, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useCartStore } from "@/store/useCartStore";

// کامپوننت داخلی که به پارامترهای آدرس دسترسی دارد
function VerifyContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const clearCart = useCartStore((state) => state.clearCart);

    const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
    const [message, setMessage] = useState("در حال استعلام وضعیت پرداخت از بانک...");
    const [refId, setRefId] = useState("");
    const [orderNumber, setOrderNumber] = useState("");

    useEffect(() => {
        const authority = searchParams.get("Authority");
        const paymentStatus = searchParams.get("Status");

        if (!authority) {
            setStatus("error");
            setMessage("اطلاعات پرداخت معتبر نیست.");
            return;
        }

        const verifyPayment = async () => {
            try {
                const res = await fetch("/api/payment/verify", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ authority, status: paymentStatus }),
                });

                const data = await res.json();

                if (res.ok && data.success) {
                    setStatus("success");
                    setRefId(data.refId);
                    setOrderNumber(data.orderNumber);
                    setMessage("پرداخت شما با موفقیت انجام شد.");

                    // 🔥 جادوی اصلی: خالی کردن سبد خرید بعد از پرداخت موفق
                    clearCart();
                } else {
                    setStatus("error");
                    setMessage(data.error || "خطا در تایید پرداخت.");
                }
            } catch (error) {
                setStatus("error");
                setMessage("ارتباط با سرور برقرار نشد.");
            }
        };

        verifyPayment();
    }, [searchParams, clearCart]);

    return (
        <div className="max-w-md mx-auto px-4 py-20">
            <div className="bg-card p-8 rounded-3xl border border-border/50 shadow-lg text-center space-y-6">

                {status === "loading" && (
                    <div className="flex flex-col items-center justify-center space-y-4 py-8">
                        <Loader2 className="w-16 h-16 text-primary animate-spin" />
                        <h1 className="text-xl font-bold text-foreground">{message}</h1>
                        <p className="text-sm text-foreground/50">لطفاً صفحه را نبندید.</p>
                    </div>
                )}

                {status === "success" && (
                    <div className="flex flex-col items-center space-y-6">
                        <div className="w-20 h-20 bg-green-500/10 text-green-500 rounded-full flex items-center justify-center mb-2">
                            <CheckCircle2 className="w-12 h-12" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-black text-green-600 mb-2">{message}</h1>
                            <p className="text-sm text-foreground/70">سفارش شما ثبت شد و در اسرع وقت ارسال می‌گردد.</p>
                        </div>

                        <div className="w-full bg-secondary/10 p-4 rounded-2xl space-y-3 text-sm">
                            <div className="flex justify-between items-center border-b border-border/50 pb-2">
                                <span className="text-foreground/60">شماره سفارش:</span>
                                <span className="font-bold font-mono">{orderNumber}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-foreground/60">شماره پیگیری (رسید):</span>
                                <span className="font-bold font-mono text-primary">{refId}</span>
                            </div>
                        </div>

                        <Link href="/products" className="w-full flex items-center justify-center gap-2 h-12 rounded-xl bg-primary text-primary-foreground font-bold hover:opacity-90 transition-opacity">
                            بازگشت به فروشگاه <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>
                )}

                {status === "error" && (
                    <div className="flex flex-col items-center space-y-6">
                        <div className="w-20 h-20 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mb-2">
                            <XCircle className="w-12 h-12" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-black text-red-500 mb-2">پرداخت ناموفق!</h1>
                            <p className="text-sm text-foreground/70">{message}</p>
                        </div>
                        <Link href="/cart" className="w-full flex items-center justify-center gap-2 h-12 rounded-xl border-2 border-primary text-primary font-bold hover:bg-primary/5 transition-colors">
                            بازگشت به سبد خرید
                        </Link>
                    </div>
                )}

            </div>
        </div>
    );
}

// کامپوننت اصلی که از Suspense برای هندل کردن useSearchParams استفاده می‌کند
export default function VerifyPaymentPage() {
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center">در حال بارگذاری...</div>}>
            <VerifyContent />
        </Suspense>
    );
}