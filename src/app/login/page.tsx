"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowRight, Smartphone, KeyRound, User } from "lucide-react";

// تبدیل اعداد فارسی/عربی به انگلیسی در لحظه تایپ کاربر
const normalizeDigits = (val: string) =>
    val
        .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d).toString())
        .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d).toString())
        .replace(/[^0-9]/g, "");

export default function AuthPage() {
    const [step, setStep] = useState<1 | 2>(1);
    const [isNewUser, setIsNewUser] = useState(false);

    const [phoneNumber, setPhoneNumber] = useState("");
    const [code, setCode] = useState("");
    const [name, setName] = useState("");

    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [countdown, setCountdown] = useState(120);
    const router = useRouter();

    useEffect(() => {
        let timer: NodeJS.Timeout;
        if (step === 2 && countdown > 0) {
            timer = setTimeout(() => setCountdown(c => c - 1), 1000);
        }
        return () => clearTimeout(timer);
    }, [step, countdown]);

    const formatTime = (seconds: number) => {
        const m = Math.floor(seconds / 60).toString().padStart(2, "0");
        const s = (seconds % 60).toString().padStart(2, "0");
        return `${m}:${s}`;
    };

    const handleSendCode = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setIsLoading(true);

        try {
            const res = await fetch("/api/auth/send-otp", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ phoneNumber }),
            });
            const data = await res.json();

            if (!res.ok) throw new Error(data.error);

            setIsNewUser(data.isNewUser);
            setStep(2);
            setCountdown(120);
        } catch (err: any) {
            setError(err.message || "خطایی رخ داد");
        } finally {
            setIsLoading(false);
        }
    };

    const handleVerifyCode = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isNewUser && name.trim().length < 2) {
            return setError("لطفاً نام و نام خانوادگی خود را وارد کنید");
        }

        setError("");
        setIsLoading(true);

        const res = await signIn("credentials", {
            phoneNumber,
            code,
            name: isNewUser ? name.trim() : "",
            redirect: false,
        });

        if (res?.error) {
            setError(res.error);
            setIsLoading(false);
        } else if (res?.ok) {
            router.push("/dashboard");
            router.refresh();
        }
    };

    return (
        <main className="min-h-screen flex items-center justify-center bg-background p-4 relative overflow-hidden">
            {/* بک‌گراند ملایم متناسب با تم متین هوم */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary/10 rounded-full blur-[120px] pointer-events-none"></div>

            <div className="w-full max-w-md bg-card p-8 rounded-[2rem] border border-border/50 shadow-xl relative z-10">
                <Link href="/" className="absolute top-6 right-6 text-foreground/50 hover:text-primary transition-colors">
                    <ArrowRight className="w-6 h-6" />
                </Link>

                <div className="flex flex-col items-center text-center space-y-3 mb-8 pt-4">
                    <span className="text-2xl font-black text-primary tracking-tight mb-1">کالای خواب متین</span>
                    <h1 className="text-xl font-black text-foreground">
                        {step === 1 ? "ورود یا ثبت‌نام" : "تایید شماره موبایل"}
                    </h1>
                    <p className="text-sm text-foreground/60 leading-relaxed px-4">
                        {step === 1
                            ? "برای ورود یا ایجاد حساب، شماره موبایل خود را وارد کنید."
                            : `کد پیامک شده به شماره ${phoneNumber} را وارد کنید.`}
                    </p>
                </div>

                {error && (
                    <div className="mb-6 bg-destructive/10 border border-destructive/20 text-destructive p-3 rounded-xl text-sm text-center font-bold">
                        {error}
                    </div>
                )}

                {step === 1 ? (
                    <form onSubmit={handleSendCode} className="space-y-6">
                        <div className="relative">
                            <Smartphone className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground/40" />
                            <Input
                                type="tel"
                                inputMode="numeric"
                                maxLength={11}
                                value={phoneNumber}
                                onChange={(e) => setPhoneNumber(normalizeDigits(e.target.value))}
                                placeholder="09123456789"
                                dir="ltr"
                                required
                                className="w-full h-14 pr-12 text-left font-sans text-lg bg-background border-border/60 focus-visible:ring-primary text-foreground rounded-2xl placeholder:text-foreground/30"
                            />
                        </div>
                        <Button type="submit" disabled={isLoading} className="w-full h-14 rounded-2xl bg-primary hover:opacity-90 text-primary-foreground font-bold text-base shadow-lg shadow-primary/20 transition-all">
                            {isLoading ? "در حال ارسال پیامک..." : "دریافت کد تایید"}
                        </Button>
                    </form>
                ) : (
                    <form onSubmit={handleVerifyCode} className="space-y-6">
                        {isNewUser && (
                            <div className="space-y-2">
                                <label className="text-sm font-bold text-foreground/80">نام و نام خانوادگی</label>
                                <div className="relative">
                                    <User className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground/40" />
                                    <Input
                                        type="text"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="نام خود را برای ثبت‌نام وارد کنید"
                                        required
                                        className="w-full h-14 pr-12 text-base font-medium bg-background border-border/60 focus-visible:ring-primary text-foreground rounded-2xl placeholder:text-foreground/30"
                                    />
                                </div>
                            </div>
                        )}

                        <div className="space-y-2">
                            <label className="text-sm font-bold text-foreground/80">کد ۵ رقمی پیامک شده</label>
                            <div className="relative">
                                <KeyRound className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground/40" />
                                <Input
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    maxLength={5}
                                    value={code}
                                    onChange={(e) => setCode(normalizeDigits(e.target.value))}
                                    placeholder="- - - - -"
                                    dir="ltr"
                                    required
                                    className="w-full h-14 pr-12 text-center tracking-[1em] font-sans text-2xl font-black bg-background border-border/60 focus-visible:ring-primary text-foreground rounded-2xl placeholder:text-foreground/30 placeholder:tracking-normal"
                                />
                            </div>
                        </div>

                        <Button type="submit" disabled={isLoading} className="w-full h-14 rounded-2xl bg-primary hover:opacity-90 text-primary-foreground font-bold text-base shadow-lg shadow-primary/20 transition-all">
                            {isLoading ? "در حال بررسی..." : "تایید و ورود"}
                        </Button>

                        <div className="text-center text-sm font-medium pt-2 space-y-2">
                            {countdown > 0 ? (
                                <span className="text-foreground/60">ارسال مجدد کد تا <span className="text-primary font-sans font-bold">{formatTime(countdown)}</span> دیگر</span>
                            ) : (
                                <button type="button" onClick={handleSendCode} className="text-primary hover:underline font-bold transition-colors">
                                    ارسال مجدد کد
                                </button>
                            )}
                            <div>
                                <button type="button" onClick={() => setStep(1)} className="text-foreground/50 hover:text-foreground transition-colors text-xs pt-2">
                                    ویرایش شماره موبایل
                                </button>
                            </div>
                        </div>
                    </form>
                )}
            </div>
        </main>
    );
}
