"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Save, Loader2, ArrowRight, Edit } from "lucide-react";
import Link from "next/link";

export default function EditAddressPage() {
    const router = useRouter();
    const params = useParams();
    const addressId = params.id as string;

    const [isLoading, setIsLoading] = useState(false);
    const [isFetching, setIsFetching] = useState(true);
    const [error, setError] = useState("");

    const [formData, setFormData] = useState({
        receiver: "", phone: "", province: "", city: "", postalCode: "", fullAddress: "", isDefault: false
    });

    useEffect(() => {
        const fetchAddress = async () => {
            try {
                const res = await fetch(`/api/user/addresses/${addressId}`);
                const data = await res.json();
                if (!res.ok) throw new Error(data.error);

                setFormData({
                    receiver: data.address.receiver,
                    phone: data.address.phone,
                    province: data.address.province,
                    city: data.address.city,
                    postalCode: data.address.postalCode,
                    fullAddress: data.address.fullAddress,
                    isDefault: data.address.isDefault
                });
            } catch {
                setError("خطا در دریافت اطلاعات آدرس.");
            } finally {
                setIsFetching(false);
            }
        };
        fetchAddress();
    }, [addressId]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        const val = type === "checkbox" ? (e.target as HTMLInputElement).checked : value;
        setFormData(prev => ({ ...prev, [name]: val }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError("");

        try {
            const res = await fetch(`/api/user/addresses/${addressId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formData),
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "خطا در ویرایش آدرس");

            router.push("/dashboard/addresses");
            router.refresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : "خطا در ویرایش آدرس");
        } finally {
            setIsLoading(false);
        }
    };

    if (isFetching) return <div className="flex justify-center py-20"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>;

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-secondary/10 text-foreground rounded-2xl flex items-center justify-center">
                        <Edit className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-black text-foreground">ویرایش آدرس</h1>
                    </div>
                </div>
                <Link href="/dashboard/addresses" className="flex items-center gap-2 text-sm font-bold text-foreground/60 hover:text-primary">
                    <ArrowRight className="w-4 h-4" /> بازگشت
                </Link>
            </div>

            <form onSubmit={handleSubmit} className="bg-card p-6 md:p-8 rounded-3xl border border-border/50 shadow-sm space-y-6">
                {error && <div className="p-4 rounded-xl text-sm font-bold bg-red-500/10 text-red-500">{error}</div>}

                {/* دقیقاً همان فیلدهای فرم افزودن */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <label className="text-sm font-bold text-foreground">نام و نام خانوادگی گیرنده</label>
                        <Input name="receiver" value={formData.receiver} onChange={handleChange} required className="h-12 rounded-xl bg-background" />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-bold text-foreground">شماره موبایل گیرنده</label>
                        <Input name="phone" value={formData.phone} onChange={handleChange} required dir="ltr" className="h-12 rounded-xl text-left bg-background" />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-bold text-foreground">استان</label>
                        <Input name="province" value={formData.province} onChange={handleChange} required className="h-12 rounded-xl bg-background" />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-bold text-foreground">شهر</label>
                        <Input name="city" value={formData.city} onChange={handleChange} required className="h-12 rounded-xl bg-background" />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                        <label className="text-sm font-bold text-foreground">کد پستی</label>
                        <Input name="postalCode" value={formData.postalCode} onChange={handleChange} required dir="ltr" maxLength={10} className="h-12 rounded-xl text-left bg-background" />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                        <label className="text-sm font-bold text-foreground">آدرس دقیق پستی</label>
                        <textarea name="fullAddress" value={formData.fullAddress} onChange={handleChange} required rows={3} className="w-full p-4 rounded-xl border border-input bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"></textarea>
                    </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                    <input type="checkbox" id="isDefault" name="isDefault" checked={formData.isDefault} onChange={handleChange} className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary" />
                    <label htmlFor="isDefault" className="text-sm font-medium text-foreground cursor-pointer">تنظیم به عنوان آدرس پیش‌فرض</label>
                </div>

                <Button type="submit" disabled={isLoading} className="w-full h-12 rounded-xl font-bold">
                    {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Save className="w-5 h-5 ml-2" /> ذخیره تغییرات</>}
                </Button>
            </form>
        </div>
    );
}
