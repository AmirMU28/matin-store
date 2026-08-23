"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowRight, Smartphone, Lock } from "lucide-react"; // آیکون قفل اضافه شد

export default function LoginPage() {
    const [phoneNumber, setPhoneNumber] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const router = useRouter();

    const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError("");
        setIsLoading(true);

        // ارسال درخواست لاگین به NextAuth
        const res = await signIn("credentials", {
            phoneNumber,
            password,
            redirect: false,
        });

        if (res?.error) {
            setError(res.error); // نمایش خطای دیتابیس (مثل رمز اشتباه)
            setIsLoading(false);
        } else if (res?.ok) {
            router.push("/dashboard");
            router.refresh();
        }
    };

    return (
        <main className="min-h-screen flex items-center justify-center bg-background/50 p-4">
            <div className="w-full max-w-md bg-card p-8 rounded-[2rem] border border-border/50 shadow-xl relative">

                {/* دکمه بازگشت */}
                <Link href="/" className="absolute top-6 right-6 text-foreground/50 hover:text-foreground transition-colors">
                    <ArrowRight className="w-5 h-5" />
                </Link>

                {/* هدر لاگین */}
                <div className="flex flex-col items-center text-center space-y-4 mb-10 pt-4">
                    <Link href="/" className="flex items-center gap-2 mb-2">
                        <span className="text-4xl font-black text-primary tracking-tighter">متین</span>
                    </Link>
                    <h1 className="text-2xl font-black text-foreground">ورود به حساب</h1>
                    <p className="text-sm text-foreground/60 leading-relaxed px-4">
                        برای ورود به حساب کاربری، لطفاً شماره موبایل و رمز عبور خود را وارد کنید.
                    </p>
                </div>

                {/* نمایش خطای سرور */}
                {error && (
                    <div className="mb-6 bg-red-500/10 border border-red-500/20 text-red-500 p-3 rounded-xl text-sm text-center font-medium">
                        {error}
                    </div>
                )}

                {/* فرم ورود */}
                <form onSubmit={handleLogin} className="space-y-6">
                    <div className="space-y-4">
                        {/* فیلد شماره موبایل */}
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
                                    placeholder="********"
                                    dir="ltr"
                                    required
                                    className="w-full h-14 pr-12 text-left font-sans text-lg bg-background border-border/80 focus-visible:ring-primary rounded-2xl"
                                />
                            </div>
                        </div>
                    </div>

                    {/* دکمه سابمیت */}
                    <Button
                        type="submit"
                        disabled={isLoading}
                        size="lg"
                        className="w-full h-14 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-base shadow-md shadow-primary/20"
                    >
                        {isLoading ? "در حال ورود..." : "ورود به حساب"}
                    </Button>
                </form>

                {/* لینک به ثبت‌نام */}
                <div className="mt-6 text-center text-sm text-foreground/70">
                    حساب کاربری ندارید؟ <Link href="/register" className="text-primary font-bold hover:underline">ثبت‌نام کنید</Link>
                </div>

                {/* فوتر لاگین */}
                <div className="mt-8 text-center text-xs text-foreground/50 leading-loose">
                    با ورود در سایت متین، شما <Link href="#" className="text-primary hover:underline font-medium">شرایط و قوانین</Link> استفاده از سرویس‌های سایت و <Link href="#" className="text-primary hover:underline font-medium">قوانین حریم خصوصی</Link> آن را می‌پذیرید.
                </div>

            </div>
        </main>
    );
}