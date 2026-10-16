"use client";

import { useState } from "react";
import { ImagePlus, Trash2, Loader2 } from "lucide-react";

interface Props {
    defaultValue?: string | null;
}

export default function ArticleImageUploader({ defaultValue = "" }: Props) {
    const [imageUrl, setImageUrl] = useState<string>(defaultValue || "");
    const [isUploading, setIsUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        setError(null);

        const formData = new FormData();
        formData.append("file", file);

        try {
            const res = await fetch("/api/upload", {
                method: "POST",
                body: formData,
            });

            const data = await res.json();

            if (!res.ok) {
                setError(data.error || "خطا در آپلود تصویر");
            } else {
                setImageUrl(data.url);
            }
        } catch (err) {
            setError("خطا در ارتباط با سرور هنگام آپلود");
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div className="space-y-2">
            <label className="text-xs font-bold text-foreground/70 block">
                تصویر جلد مقاله (Cover Image)
            </label>

            {/* این اینپوت مخفی آدرس عکس را به Server Action تحویل می‌دهد */}
            <input type="hidden" name="image" value={imageUrl} />

            {imageUrl ? (
                <div className="relative w-full max-w-md aspect-[16/9] rounded-2xl overflow-hidden border border-border/50 bg-secondary/5 group">
                    <img
                        src={imageUrl}
                        alt="پیش‌نمایش جلد مقاله"
                        className="w-full h-full object-cover"
                    />
                    <button
                        type="button"
                        onClick={() => setImageUrl("")}
                        className="absolute top-3 left-3 bg-destructive text-white p-2 rounded-xl shadow-md hover:opacity-90 transition-opacity flex items-center gap-1 text-xs font-bold"
                    >
                        <Trash2 className="w-4 h-4" /> حذف عکس
                    </button>
                </div>
            ) : (
                <label className="flex flex-col items-center justify-center w-full max-w-md h-36 border-2 border-dashed border-border/70 rounded-2xl cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6 text-foreground/60">
                        {isUploading ? (
                            <>
                                <Loader2 className="w-8 h-8 mb-2 text-primary animate-spin" />
                                <p className="text-xs font-bold">در حال آپلود تصویر...</p>
                            </>
                        ) : (
                            <>
                                <ImagePlus className="w-8 h-8 mb-2 text-primary/70" />
                                <p className="text-xs font-bold">برای انتخاب عکس جلد کلیک کنید</p>
                                <p className="text-[10px] text-foreground/40 mt-1">حداکثر ۵ مگابایت (پیشنهادی: افقی ۱۶:۹)</p>
                            </>
                        )}
                    </div>
                    <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        disabled={isUploading}
                        className="hidden"
                    />
                </label>
            )}

            {error && <p className="text-xs text-destructive font-bold">{error}</p>}
        </div>
    );
}