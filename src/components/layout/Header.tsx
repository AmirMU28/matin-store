"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Search, ShoppingBag, User, Menu, ChevronDown, Home, Box, Info, LayoutDashboard, BookOpen, Heart } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useCartStore } from "@/store/useCartStore";
import { useSession } from "next-auth/react";

interface Category {
    id: string;
    name: string;
    slug: string;
}

export default function Header() {
    const [isMounted, setIsMounted] = useState(false);
    const [isMobileCategoriesOpen, setIsMobileCategoriesOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [categories, setCategories] = useState<Category[]>([]);

    // استیت جدید برای نگهداری تعداد آیتم‌های ویش‌لیست
    const [wishlistCount, setWishlistCount] = useState(0);

    const pathname = usePathname();
    const router = useRouter();
    const totalItems = useCartStore((state) => state.getTotalItems());

    // گرفتن سشن برای چک کردن لاگین بودن کاربر
    const { data: session } = useSession();

    // 🚀 واکشی و آپدیت زنده تعداد آیتم‌های ویش‌لیست
    useEffect(() => {
        const fetchWishlistCount = async () => {
            if (session?.user) {
                try {
                    const res = await fetch("/api/wishlist/count");
                    if (res.ok) {
                        const data = await res.json();
                        setWishlistCount(data.count || 0);
                    }
                } catch (error) {
                    console.error("Failed to fetch wishlist count", error);
                }
            }
        };

        // دفعه اول که صفحه لود میشه عدد رو بگیره
        fetchWishlistCount();

        // 🔥 نصب گوش‌کننده: هر وقت یه جایی تو سایت دکمه قلب زده شد، سریع عدد رو آپدیت کن
        window.addEventListener("update-wishlist-count", fetchWishlistCount);

        // پاکسازی موقع خارج شدن از کامپوننت
        return () => window.removeEventListener("update-wishlist-count", fetchWishlistCount);
    }, [session]);

    // 🚀 واکشی تعداد آیتم‌های ویش‌لیست (فقط اگر کاربر لاگین باشد)
    useEffect(() => {
        const fetchWishlistCount = async () => {
            if (session?.user) {
                try {
                    const res = await fetch("/api/wishlist/count");
                    if (res.ok) {
                        const data = await res.json();
                        setWishlistCount(data.count || 0);
                    }
                } catch (error) {
                    console.error("Failed to fetch wishlist count", error);
                }
            }
        };
        fetchWishlistCount();
    }, [session]);

    if (pathname.startsWith("/login") || pathname.startsWith("/register") || pathname.startsWith("/checkout") || pathname.startsWith("/admin")) {
        return null;
    }

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (searchQuery.trim()) {
            router.push(`/products?search=${encodeURIComponent(searchQuery)}`);
            (document.activeElement as HTMLElement)?.blur();
        }
    };

    const renderSearchForm = () => (
        <form onSubmit={handleSearch} className="relative w-full" role="search">
            <button
                type="submit"
                aria-label="شروع جستجو"
                title="جستجو"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-10 w-10 flex items-center justify-center text-muted-foreground hover:text-primary transition-colors"
            >
                <Search className="w-5 h-5" />
            </button>
            <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجوی محصول..."
                aria-label="عبارت جستجوی محصول"
                className="w-full pr-12 h-11 bg-card border-border/50 focus-visible:ring-primary rounded-full shadow-sm text-sm outline-none"
            />
        </form>
    );

    const renderCategoriesList = () => {
        if (categories.length === 0) {
            return <div className="px-4 py-3 text-sm text-muted-foreground">در حال بارگذاری...</div>;
        }
        return categories.map((cat) => (
            <Link
                key={cat.id}
                href={`/category/${cat.slug}`}
                className="px-4 py-3 text-sm font-medium hover:bg-secondary/10 hover:text-primary transition-colors border-b border-border/30 last:border-0"
            >
                {cat.name}
            </Link>
        ));
    };

    return (
        <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-md">
            <div className="container mx-auto px-4 py-3 md:h-20 flex flex-col md:flex-row items-center justify-between gap-4">

                <div className="flex items-center justify-between w-full md:w-auto">
                    <div className="flex items-center gap-3">
                        <div className="md:hidden">
                            <Sheet>
                                <SheetTrigger aria-label="باز کردن منو" title="باز کردن منو" className="flex h-10 w-10 items-center justify-center rounded-full text-foreground/70 hover:bg-accent/10 hover:text-primary transition-colors drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]">
                                    <Menu className="h-6 w-6" />
                                </SheetTrigger>
                                <SheetContent side="right" className="w-[300px] sm:w-[350px] p-6 overflow-y-auto bg-background/35 backdrop-blur-2xl shadow-2xl">
                                    <div className="flex flex-col gap-8 mt-8">
                                        <Link href="/" aria-label="بازگشت به صفحه اصلی" className="text-3xl font-black text-primary tracking-tighter mb-4">
                                            کالای خواب متین
                                        </Link>
                                        <nav className="flex flex-col gap-4">
                                            <Link href="/" className="flex items-center gap-3 text-foreground/80 hover:text-primary font-medium">
                                                <Home className="w-5 h-5" /> صفحه اصلی
                                            </Link>
                                            <Link href="/dashboard" className="flex items-center gap-3 text-foreground/80 hover:text-primary/80 font-bold bg-primary/5 p-2 rounded-lg">
                                                <LayoutDashboard className="w-5 h-5" /> داشبورد کاربری
                                            </Link>
                                            <Link href="/products" className="flex items-center gap-3 text-foreground/80 hover:text-primary font-medium">
                                                <Box className="w-5 h-5" /> همه محصولات
                                            </Link>

                                            <div className="flex flex-col gap-2">
                                                <button
                                                    onClick={() => setIsMobileCategoriesOpen(!isMobileCategoriesOpen)}
                                                    className="flex items-center justify-between text-foreground/80 hover:text-primary font-medium w-full"
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <Box className="w-5 h-5" /> دسته‌بندی‌ها
                                                    </div>
                                                    <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isMobileCategoriesOpen ? "rotate-180" : ""}`} />
                                                </button>

                                                <div className={`pl-8 flex-col gap-3 border-l-2 border-border/50 ml-2 overflow-hidden transition-transform duration-300 ${isMobileCategoriesOpen ? "flex max-h-screen opacity-100 mt-2" : "max-h-0 opacity-0"}`}>
                                                    <Link href="/categories" className="text-sm font-bold text-primary mb-2 block">نمایش همه دسته‌بندی‌ها</Link>
                                                    {categories.map((cat) => (
                                                        <Link key={cat.id} href={`/category/${cat.slug}`} className="text-sm text-foreground/70 hover:text-primary block">
                                                            {cat.name}
                                                        </Link>
                                                    ))}
                                                </div>
                                            </div>

                                            <Link href="/articles" className="flex items-center gap-3 text-foreground/80 hover:text-primary font-medium mt-2">
                                                <BookOpen className="w-5 h-5" /> مقالات
                                            </Link>
                                            <Link href="/about" className="flex items-center gap-3 text-foreground/80 hover:text-primary font-medium mt-2">
                                                <Info className="w-5 h-5" /> درباره ما
                                            </Link>
                                        </nav>
                                    </div>
                                </SheetContent>
                            </Sheet>
                        </div>

                        <Link href="/" className="flex items-center gap-2 shrink-0">
                            <span aria-label="بازگشت به صفحه اصلی" className="text-lg font-black text-primary tracking-tighter drop-shadow-[0_0_8px_rgba(255,255,255,0.8)] whitespace-nowrap" >
                                کالای خواب متین
                            </span>
                        </Link>
                    </div>

                    <div className="flex items-center gap-3 md:hidden">

                        {/* 🔥 1. موبایل: دکمه علاقه‌مندی‌ها با شمارنده (سمت راست‌ترین) */}
                        <Link href="/dashboard/wishlist" aria-label="علاقه‌مندی‌ها" title="علاقه‌مندی‌ها" className="relative p-2 text-foreground/80 hover:text-primary transition-colors drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]" >
                            <Heart className="w-6 h-6" />
                            {isMounted && wishlistCount > 0 && (
                                <span className="absolute -top-1 -right-1 flex items-center justify-center w-5 h-5 bg-red-500 text-white text-[10px] font-black rounded-full shadow-sm">
                                    {wishlistCount.toLocaleString("fa-IR")}
                                </span>
                            )}
                        </Link>

                        {/* 🔥 2. موبایل: داشبورد کاربری (وسط) */}
                        <Link href="/dashboard" aria-label="داشبورد کاربری" title="داشبورد کاربری" className="p-2 text-foreground/80 hover:text-primary transition-colors drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]" >
                            <User className="w-6 h-6" />
                        </Link>

                        {/* 🔥 3. موبایل: سبد خرید (سمت چپ‌ترین) */}
                        <Link href="/cart" aria-label="باز کردن سبد خرید" title="باز کردن سبد خرید" className="relative p-2 text-foreground/80 hover:text-primary transition-colors drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]" >
                            <ShoppingBag className="w-6 h-6" />
                            {isMounted && totalItems > 0 && (
                                <span className="absolute -top-1 -right-1 flex items-center justify-center w-5 h-5 bg-primary text-primary-foreground text-[10px] font-black rounded-full shadow-sm">
                                    {totalItems.toLocaleString("fa-IR")}
                                </span>
                            )}
                        </Link>
                    </div>
                </div>

                <div className="w-full md:hidden">
                    {renderSearchForm()}
                </div>

                <nav className="hidden md:flex items-center gap-6 lg:gap-8 mr-4 w-full">
                    <Link href="/" className="text-sm font-medium text-foreground/80 hover:text-primary transition-colors shrink-0 drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]">
                        صفحه اصلی
                    </Link>

                    <div className="relative group shrink-0">
                        <button className="flex items-center gap-1 text-sm font-medium text-foreground/80 hover:text-primary transition-colors py-4 drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]">
                            دسته‌بندی‌ها
                            <ChevronDown className="w-4 h-4 transition-transform group-hover:rotate-180" />
                        </button>
                        <div className="absolute top-full right-0 w-48 bg-card border border-border/50 rounded-xl shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-transform duration-200 flex flex-col overflow-hidden z-50">
                            <Link href="/categories" className="px-4 py-3 text-sm font-black bg-primary/5 text-primary hover:bg-primary/10 transition-colors border-b border-border/50">همه دسته‌بندی‌ها</Link>
                            {renderCategoriesList()}
                        </div>
                    </div>

                    <Link href="/products" className="text-sm font-medium text-foreground/80 hover:text-primary transition-colors shrink-0 drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]">
                        فروشگاه
                    </Link>

                    <Link href="/articles" className="text-sm font-medium text-foreground/80 hover:text-primary transition-colors shrink-0 drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]">
                        مقالات
                    </Link>

                    <Link href="/dashboard" className="text-sm font-bold text-foreground/80 hover:text-primary transition-colors shrink-0 drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]">
                        داشبورد
                    </Link>

                    <div className="flex w-full md:flex-1 md:max-w-md relative mr-auto">
                        {renderSearchForm()}
                    </div>

                    <div className="flex items-center gap-3 shrink-0">

                        {/* 🔥 1. دسکتاپ: دکمه علاقه‌مندی‌ها با شمارنده (سمت راست‌ترین) */}
                        <Link href="/dashboard/wishlist" aria-label="علاقه‌مندی‌ها" title="علاقه‌مندی‌ها" className="relative p-2 text-foreground/80 hover:text-primary transition-colors drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]" >
                            <Heart className="w-6 h-6" />
                            {isMounted && wishlistCount > 0 && (
                                <span className="absolute -top-1 -right-1 flex items-center justify-center w-5 h-5 bg-red-500 text-white text-[10px] font-black rounded-full shadow-sm">
                                    {wishlistCount.toLocaleString("fa-IR")}
                                </span>
                            )}
                        </Link>

                        {/* 🔥 2. دسکتاپ: داشبورد کاربری (وسط) */}
                        <Link href="/dashboard" aria-label="داشبورد کاربری" title="داشبورد کاربری" className="p-2 text-foreground/80 hover:text-primary transition-colors drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]" >
                            <User className="w-6 h-6" />
                        </Link>

                        {/* 🔥 3. دسکتاپ: سبد خرید (سمت چپ‌ترین) */}
                        <Link href="/cart" aria-label="باز کردن سبد خرید" title="باز کردن سبد خرید" className="relative p-2 text-foreground/80 hover:text-primary transition-colors drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]" >
                            <ShoppingBag className="w-6 h-6" />
                            {isMounted && totalItems > 0 && (
                                <span className="absolute -top-1 -right-1 flex items-center justify-center w-5 h-5 bg-primary text-primary-foreground text-[10px] font-black rounded-full shadow-sm">
                                    {totalItems.toLocaleString("fa-IR")}
                                </span>
                            )}
                        </Link>
                    </div>
                </nav>

            </div>
        </header>
    );
}