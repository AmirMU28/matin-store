import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowRight, Edit2, KeyRound } from "lucide-react";

export default function VerifyPage() {
    return (
        <main className="min-h-screen flex items-center justify-center bg-background/50 p-4">
            <div className="w-full max-w-md bg-card p-8 rounded-[2rem] border border-border/50 shadow-xl relative">

                {/* دکمه بازگشت */}
                <Link href="/login" className="absolute top-6 right-6 text-foreground/50 hover:text-foreground transition-colors">
                    <ArrowRight className="w-5 h-5" />
                </Link>

                {/* هدر صفحه تایید */}
                <div className="flex flex-col items-center text-center space-y-4 mb-8 pt-4">
                    <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center text-primary mb-2">
                        <KeyRound className="w-8 h-8" />
                    </div>
                    <h1 className="text-2xl font-black text-foreground">کد تایید را وارد کنید</h1>
                    <p className="text-sm text-foreground/60 leading-relaxed px-4">
                        کد ۵ رقمی ارسال شده به شماره زیر را وارد کنید.
                    </p>

                    {/* نمایش شماره و دکمه ویرایش */}
                    <div className="flex items-center gap-2 bg-secondary/5 px-4 py-2 rounded-full border border-border/50">
                        <span className="font-bold text-foreground tracking-widest dir-ltr">۰۹۱۲۳۴۵۶۷۸۹</span>
                        <Link href="/login" className="text-secondary hover:text-secondary/80 p-1">
                            <Edit2 className="w-4 h-4" />
                        </Link>
                    </div>
                </div>

                {/* فرم ورود کد */}
                <div className="space-y-6">
                    <div className="relative flex justify-center">
                        <Input
                            type="text"
                            maxLength={5}
                            placeholder="- - - - -"
                            dir="ltr"
                            className="w-full h-16 text-center font-sans text-3xl font-black tracking-[1em] bg-background border-border/80 focus-visible:ring-primary rounded-2xl placeholder:text-2xl placeholder:tracking-normal"
                        />
                    </div>

                    <Button size="lg" className="w-full h-14 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-base shadow-md shadow-primary/20">
                        تایید و ادامه
                    </Button>
                </div>

                {/* دریافت مجدد کد */}
                <div className="mt-8 text-center text-sm font-medium">
                    <span className="text-foreground/50">ارسال مجدد کد تا </span>
                    <span className="text-primary mx-1">۰۱:۵۹</span>
                    <span className="text-foreground/50">دیگر</span>
                </div>

            </div>
        </main>
    );
}