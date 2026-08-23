"use client";

import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

export default function SalesChart({ orders }: { orders: any[] }) {
    // مرتب‌سازی سفارشات بر اساس تاریخ
    const sortedOrders = [...orders].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    // ساخت داده‌های چارت (افزودن یک نقطه مبدا صفر برای اینکه منحنی از پایین شروع شود)
    const data = [
        { name: "شروع", amount: 0, date: "" },
        ...sortedOrders.map((order, index) => ({
            name: `سفارش ${index + 1}`,
            amount: order.totalAmount,
            date: new Date(order.createdAt).toLocaleDateString("fa-IR")
        }))
    ];

    return (
        <div className="h-72 w-full dir-ltr pt-4">
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
                    <defs>
                        <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                    <XAxis dataKey="name" stroke="hsl(var(--foreground))" opacity={0.5} fontSize={10} />
                    <YAxis
                        stroke="hsl(var(--foreground))"
                        opacity={0.5}
                        fontSize={10}
                        tickFormatter={(value) => `${value.toLocaleString("fa-IR")}`}
                    />
                    <Tooltip
                        content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                                const data = payload[0].payload;
                                if (data.amount === 0) return null; // نقطه صفر رو پاپ‌آپ نده
                                return (
                                    <div className="bg-card border border-border/50 p-3 rounded-2xl shadow-lg text-right space-y-1 dir-rtl">
                                        <p className="text-xs font-black text-foreground">{data.name}</p>
                                        <p className="text-xs text-primary font-bold">
                                            مبلغ: {data.amount.toLocaleString("fa-IR")} تومان
                                        </p>
                                        <p className="text-[10px] text-foreground/50">{data.date}</p>
                                    </div>
                                );
                            }
                            return null;
                        }}
                    />
                    {/* استفاده از نوع monotone برای ایجاد منحنیِ نرم و هلالی */}
                    <Area
                        type="monotone"
                        dataKey="amount"
                        stroke="hsl(var(--primary))"
                        strokeWidth={3}
                        fillOpacity={1}
                        fill="url(#colorAmount)"
                        dot={{ r: 4, fill: "hsl(var(--primary))" }}
                        activeDot={{ r: 6, stroke: "hsl(var(--card))", strokeWidth: 2 }}
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
}