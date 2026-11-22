"use client";

import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";

type Preview = { title: string; html: string; image: string | null };

export default function ArticlePreview({ preview }: { preview: (data: FormData) => Promise<Preview> }) {
    const ref = useRef<HTMLButtonElement>(null);
    const [result, setResult] = useState<Preview | null>(null);
    const [error, setError] = useState(false);
    const [loading, startPreview] = useTransition();

    function loadPreview() {
        const form = ref.current?.closest("form");
        if (!form) return;
        const fields = new FormData(form);
        const selected = new FormData();
        for (const field of ["title", "content", "image"]) {
            const value = fields.get(field);
            if (typeof value === "string") selected.set(field, value);
        }
        setError(false);
        startPreview(async () => {
            try { setResult(await preview(selected)); }
            catch { setError(true); }
        });
    }

    return (
        <div className="space-y-3">
            <Button ref={ref} type="button" variant="outline" onClick={loadPreview} disabled={loading}>{loading ? "در حال ساخت پیش‌نمایش…" : "پیش‌نمایش مقاله"}</Button>
            {error && <p role="alert" className="text-sm text-red-600">پیش‌نمایش آماده نشد.</p>}
            {result && <article aria-label="پیش‌نمایش مقاله" className="space-y-3 rounded-xl border border-border bg-background p-4">
                <h2 className="text-xl font-black">{result.title || "بدون عنوان"}</h2>
                {result.image && <div className="h-36 rounded-lg bg-cover bg-center" role="img" aria-label="تصویر جلد مقاله" style={{ backgroundImage: `url(${JSON.stringify(result.image)})` }} />}
                <div className="prose max-w-none text-foreground" dangerouslySetInnerHTML={{ __html: result.html }} />
            </article>}
        </div>
    );
}
