"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { User, Smartphone, Lock, ArrowRight, UserPlus } from "lucide-react";

export default function RegisterPage() {
    const [name, setName] = useState("");
    const [phoneNumber, setPhoneNumber] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const router = useRouter();

    const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError("");
        setIsLoading(true);

        try {
            // ۱. ارسال اطلاعات به API ثبت‌نامی که ساختیم
            const res = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, phoneNumber, password }),
            });

            const data = await res.json();

            if (!res.ok) {
                // نمایش خطای Zod یا دیتابیس (مثلاً کاربر تکراری)
                setError(data.error || "خطایی در ثبت‌نام رخ داد");
                setIsLoading(false);
                return;
            }

            // ۲. اگر ثبت‌نام موفق بود، بلافاصله کاربر را لاگین می‌کنیم
            const loginRes = await signIn("credentials", {
                phoneNumber,
                password,
                redirect: false,
            });

            if (loginRes?.error) {
                setError("ثبت‌نام انجام شد اما در ورود خودکار مشکلی پیش آمد. لطفاً از صفحه ورود اقدام کنید.");
                setIsLoading(false);
            } else if (loginRes?.ok) {
                // ۳. انتقال به داشبورد
                router.push("/dashboard");
                router.refresh();
            }
        } catch (err) {
            setError("خطایی در ارتباط با سرور رخ داد.");
            setIsLoading(false);
        }
    };

    return (
        <main className="min-h-screen flex items-center justify-center bg-background/50 p-4">
            <div className="w-full max-w-md bg-card p-8 rounded-[2rem] border border-border/50 shadow-xl relative">

                {/* دکمه بازگشت به لاگین یا خانه */}
                <Link href="/login" className="absolute top-6 right-6 text-foreground/50 hover:text-foreground transition-colors">
                    <ArrowRight className="w-5 h-5" />
                </Link>

                {/* هدر ثبت‌نام */}
                <div className="flex flex-col items-center text-center space-y-4 mb-10 pt-4">
                    <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center text-primary mb-2">
                        <UserPlus className="w-8 h-8" />
                    </div>
                    <h1 className="text-2xl font-black text-foreground">ایجاد حساب کاربری</h1>
                    <p className="text-sm text-foreground/60 leading-relaxed px-4">
                        برای ثبت‌نام و استفاده از امکانات سایت، لطفاً اطلاعات خود را وارد کنید.
                    </p>
                </div>

                {/* نمایش پیام خطا */}
                {error && (
                    <div className="mb-6 bg-red-500/10 border border-red-500/20 text-red-500 p-3 rounded-xl text-sm text-center font-medium">
                        {error}
                    </div>
                )}

                {/* فرم مشخصات */}
                <form onSubmit={handleRegister} className="space-y-6">
                    <div className="space-y-4">

                        {/* فیلد نام */}
                        <div className="space-y-3">
                            <label className="text-sm font-bold text-foreground block">نام و نام خانوادگی</label>
                            <div className="relative">
                                <User className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground/40" />
                                <Input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="مثلاً: امیرمحمد محمدی"
                                    required
                                    className="w-full h-14 pr-12 text-base font-medium bg-background border-border/80 focus-visible:ring-primary rounded-2xl"
                                />
                            </div>
                        </div>

                        {/* فیلد موبایل */}
                        <div className="space-y-3">
                            <label className="text-sm font-bold text-foreground block">شماره موبایل</label>
                            <div className="relative">
                                <Smartphone className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground/40" />
                                <Input
                                    type="tel"
                                    value={phoneNumber}
                                    onChange={(e) => setPhoneNumber(e.target.value)}
                                    placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                                    dir="ltr"
                                    required
                                    className="w-full h-14 pr-12 text-left font-sans text-lg bg-background border-border/80 focus-visible:ring-primary rounded-2xl"
                                />
                            </div>
                        </div>

                        {/* فیلد رمز عبور */}
                        <div className="space-y-3">
                            <label className="text-sm font-bold text-foreground block">رمز عبور</label>
                            <div className="relative">
                                <Lock className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground/40" />
                                <Input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="حداقل 8 کاراکتر"
                                    dir="ltr"
                                    required
                                    className="w-full h-14 pr-12 text-left font-sans text-lg bg-background border-border/80 focus-visible:ring-primary rounded-2xl"
                                />
                            </div>
                        </div>

                    </div>

                    <Button
                        type="submit"
                        disabled={isLoading}
                        size="lg"
                        className="w-full h-14 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-base shadow-md shadow-primary/20"
                    >
                        {isLoading ? "در حال ثبت اطلاعات..." : "ثبت‌نام"}
                    </Button>
                </form>

                {/* لینک به ورود */}
                <div className="mt-6 text-center text-sm text-foreground/70">
                    قبلاً ثبت‌نام کرده‌اید؟ <Link href="/login" className="text-primary font-bold hover:underline">وارد شوید</Link>
                </div>

            </div>
        </main>
    );
}