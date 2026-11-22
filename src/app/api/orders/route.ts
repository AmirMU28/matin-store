import { NextResponse } from "next/server";

export function POST() {
    return NextResponse.json({ error: "برای ثبت سفارش از صفحه پرداخت استفاده کنید." }, { status: 410 });
}
