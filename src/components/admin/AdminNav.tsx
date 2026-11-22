"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { ArrowRight, FileText, LayoutDashboard, Layers, MessageSquare, Package, ShoppingCart, Tags } from "lucide-react";

const sections = [
    { href: "/admin", label: "داشبورد", icon: LayoutDashboard },
    { href: "/admin/orders", label: "سفارش‌ها", icon: ShoppingCart },
    { href: "/admin/products", label: "محصولات", icon: Package },
    { href: "/admin/categories", label: "دسته‌بندی‌ها", icon: Tags },
    { href: "/admin/attributes", label: "ویژگی‌ها", icon: Layers },
    { href: "/admin/articles", label: "مقالات", icon: FileText },
    { href: "/admin/reviews", label: "نظرات", icon: MessageSquare },
];

export default function AdminNav() {
    const pathname = usePathname();
    return (
        <nav aria-label="مدیریت فروشگاه" className="flex gap-1.5 overflow-x-auto rounded-2xl border border-border bg-card p-2 lg:sticky lg:top-24 lg:flex-col lg:overflow-visible lg:p-3">
            {sections.map(({ href, label, icon: Icon }) => {
                const active = pathname === href || (href !== "/admin" && pathname.startsWith(href + "/"));
                return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-primary ${active ? "bg-foreground font-bold text-background" : "text-foreground/75 hover:bg-muted"}`}>
                    <Icon className="size-4" aria-hidden="true" />{label}
                </Link>;
            })}
            <Link href="/" className="flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-foreground/75 hover:bg-muted lg:mt-2 lg:border-t lg:border-border">
                <ArrowRight className="size-4" aria-hidden="true" /> فروشگاه
            </Link>
        </nav>
    );
}
