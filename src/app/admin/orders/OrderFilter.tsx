"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Filter } from "lucide-react";

export default function OrderFilter() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const currentFilter = searchParams.get("filter") || "all";

    const handleFilterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const value = e.target.value;
        if (value === "all") {
            router.push("/admin/orders");
        } else {
            router.push(`/admin/orders?filter=${value}`);
        }
        router.refresh();
    };

    return (
        <div className="flex items-center gap-2 bg-background border border-border/50 rounded-xl px-3 py-1 shadow-sm w-full sm:w-auto">
            <Filter className="w-4 h-4 text-foreground/50" />
            <select
                value={currentFilter}
                onChange={handleFilterChange}
                className="bg-transparent border-none outline-none py-1.5 text-sm font-bold text-foreground cursor-pointer w-full sm:w-auto"
            >
                <option value="all">همه زمان‌ها</option>
                <option value="today">امروز</option>
                <option value="yesterday">دیروز</option>
                <option value="last3days">۳ روز گذشته</option>
                <option value="thisWeek">این هفته (۷ روز اخیر)</option>
                <option value="lastWeek">هفته گذشته</option>
                <option value="thisMonth">این ماه (۳۰ روز اخیر)</option>
                <option value="last3months">سه ماه گذشته</option>
            </select>
        </div>
    );
}