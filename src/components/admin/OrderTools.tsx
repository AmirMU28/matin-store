"use client";

import { useState, type ReactNode } from "react";
import { Clipboard, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function OrderTools({ address, children }: { address: string; children: ReactNode }) {
    const [message, setMessage] = useState("");
    async function copy() {
        try {
            await navigator.clipboard.writeText(address);
            setMessage("مشخصات گیرنده کپی شد.");
        } catch {
            setMessage("کپی انجام نشد. نشانی را از متن انتخاب کنید.");
        }
    }
    function print() {
        document.body.classList.add("printing-order");
        try { window.print(); } finally { document.body.classList.remove("printing-order"); }
    }
    return (
        <>
            <div className="flex flex-wrap items-center gap-2 print:hidden">
                <Button type="button" variant="outline" onClick={copy} disabled={!address}><Clipboard className="size-4" /> کپی مشخصات گیرنده</Button>
                <Button type="button" variant="outline" onClick={print}><Printer className="size-4" /> چاپ برگه بسته‌بندی</Button>
                <span role="status" className="text-sm">{message}</span>
            </div>
            <section id="order-packing-slip" className="hidden print:block">{children}</section>
        </>
    );
}
