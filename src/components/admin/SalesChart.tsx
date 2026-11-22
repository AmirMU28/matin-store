"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function SalesChart({ data }: { data: { date: string; amount: number }[] }) {
    const total = data.reduce((sum, item) => sum + item.amount, 0);
    const fa = new Intl.NumberFormat("fa-IR");
    return (
        <>
            <p className="mt-3 text-sm text-foreground/65">فروش این بازه: <strong>{fa.format(total)} تومان</strong></p>
            {total === 0 ? <p className="grid min-h-56 place-items-center text-sm text-foreground/65">در این بازه فروش تأییدشده‌ای ثبت نشده است.</p> :
                <div className="mt-3 h-60 w-full" dir="ltr">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={data} margin={{ top: 10, right: 10, left: 6, bottom: 0 }}>
                            <CartesianGrid vertical={false} stroke="var(--border)" />
                            <XAxis dataKey="date" minTickGap={20} tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                            <YAxis tickFormatter={(amount) => new Intl.NumberFormat("fa-IR", { notation: "compact" }).format(Number(amount))} tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                            <Tooltip formatter={(value) => [`${fa.format(Number(value))} تومان`, "فروش"]} />
                            <Area type="monotone" dataKey="amount" fill="#A8D5BC" fillOpacity={0.4} stroke="#237555" strokeWidth={2} isAnimationActive={false} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>}
        </>
    );
}
