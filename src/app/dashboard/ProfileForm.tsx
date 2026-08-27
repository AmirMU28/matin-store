"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react"; // 👈 اضافه شدن هوک سشن
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Save, Loader2, MapPin } from "lucide-react";
import Link from "next/link";

interface ProfileFormProps {
    user: { name: string | null; };
}

export default function ProfileForm({ user }: ProfileFormProps) {
    const router = useRouter();
    const { update } = useSession(); // 👈 استخراج تابع آپدیتِ کوکیِ مرورگر
    const [name, setName] = useState(user.name || "");
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState({ type: "", text: "" });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setMessage({ type: "", text: "" });

        try {
            const res = await fetch("/api/user/profile", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name }),
            });

            if (res.ok) {
                // 🔥 جادوی اصلی اینجاست: به NextAuth می‌گوییم نام جدید را در کوکی مرورگر بازنویسی کن
                await update({ name });

                setMessage({ type: "success", text: "نام شما با موفقیت ذخیره شد." });
                router.refresh(); // این خط هم صفحات سمت سرور را از نو رندر می‌کند
            } else {
                setMessage({ type: "error", text: "خطا در ذخیره اطلاعات." });
            }
        } catch (error) {
            setMessage({ type: "error", text: "خطا در ارتباط با سرور." });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <form onSubmit={handleSubmit} className="space-y-6">
                {message.text && (
                    <div className={`p-4 rounded-xl text-sm font-bold text-center ${message.type === "success" ? "bg-green-500/10 text-green-600" : "bg-red-500/10 text-red-500"}`}>
                        {message.text}
                    </div>
                )}
                <div className="space-y-2 max-w-md">
                    <label className="text-sm font-bold text-foreground">نام و نام خانوادگی</label>
                    <Input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="h-12 rounded-xl bg-background"
                    />
                </div>
                <Button type="submit" disabled={isLoading} className="h-12 px-8 rounded-xl font-bold">
                    {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Save className="w-5 h-5 ml-2" /> ذخیره اطلاعات</>}
                </Button>
            </form>

            <div className="pt-6 border-t border-border/50">
                <div className="bg-secondary/10 p-6 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div>
                        <h3 className="font-bold text-foreground mb-1">مدیریت آدرس‌ها</h3>
                        <p className="text-xs text-foreground/60">برای افزودن، ویرایش یا حذف آدرس‌های خود به بخش آدرس‌ها بروید.</p>
                    </div>
                    <Link href="/dashboard/addresses" className="shrink-0 flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-primary/10 text-primary font-bold text-sm hover:bg-primary hover:text-primary-foreground transition-colors">
                        <MapPin className="w-4 h-4" /> آدرس‌های من
                    </Link>
                </div>
            </div>
        </div>
    );
}