"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Star, MessageSquare, CornerDownLeft, User, ShieldCheck } from "lucide-react";
import Link from "next/link";

// تایپ‌های مربوط به ساختار نظرات
type ReviewUser = { name: string | null; role: string };

type Reply = {
    id: string;
    comment: string;
    createdAt: string;
    isApproved?: boolean; // 🔥 این فیلد جا افتاده بود
    user: ReviewUser;
};

type Review = {
    id: string;
    comment: string;
    rating: number;
    createdAt: string;
    isApproved?: boolean; // 🔥 این فیلد جا افتاده بود
    user: ReviewUser;
    replies: Reply[];
};

export default function ProductReviews({ productId }: { productId: string }) {
    const { data: session } = useSession();
    const [reviews, setReviews] = useState<Review[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // استیت‌های فرم
    const [comment, setComment] = useState("");
    const [rating, setRating] = useState(5);
    const [replyingTo, setReplyingTo] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

    // واکشی نظرات از API که در مرحله قبل ساختیم
    useEffect(() => {
        const fetchReviews = async () => {
            try {
                const res = await fetch(`/api/reviews?productId=${productId}`);
                if (res.ok) {
                    const data = await res.json();
                    setReviews(data);
                }
            } catch (error) {
                console.error("خطا در دریافت نظرات", error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchReviews();
    }, [productId]);

    const handleSubmit = async (e: React.FormEvent, parentId: string | null = null) => {
        e.preventDefault();
        if (!comment.trim()) return;

        setIsSubmitting(true);
        setMessage(null);

        try {
            const res = await fetch("/api/reviews", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ productId, comment, rating, parentId }),
            });

            const data = await res.json();

            if (res.ok) {
                setMessage({ type: "success", text: data.message });

                // 🔥 ساخت شیء موقت برای نمایش آنی در رابط کاربری (بدون ریفرش)
                const newLocalItem = {
                    id: data.review.id,
                    comment: comment.trim(),
                    rating: parentId ? 5 : rating,
                    createdAt: new Date().toISOString(),
                    isApproved: data.review.isApproved,
                    user: {
                        name: session?.user?.name || "کاربر",
                        role: session?.user?.role || "USER",
                    },
                    replies: [],
                };

                if (parentId) {
                    // اگر کاربر یا ادمین روی یک نظر ریپلای زد، آن را آنی به لیست پاسخ‌های همان نظر اضافه کن
                    setReviews(prevReviews =>
                        prevReviews.map(rev => {
                            if (rev.id === parentId) {
                                return {
                                    ...rev,
                                    replies: [...rev.replies, newLocalItem]
                                };
                            }
                            return rev;
                        })
                    );
                    setReplyingTo(null); // بستن فرم ریپلای بعد از ارسال
                } else {
                    // اگر نظر اصلی بود، آن را به بالای لیست نظرات اضافه کن
                    setReviews(prev => [newLocalItem, ...prev]);
                }

                setComment("");
                setRating(5);
            } else {
                setMessage({ type: "error", text: data.error || "خطایی رخ داد" });
            }
        } catch (error) {
            setMessage({ type: "error", text: "خطا در ارتباط با سرور" });
        } finally {
            setIsSubmitting(false);
        }
    };

    // فرم ارسال نظر (داینامیک برای نظر اصلی یا ریپلای)
    const renderForm = (parentId: string | null = null) => (
        <form onSubmit={(e) => handleSubmit(e, parentId)} className="bg-secondary/5 p-4 sm:p-6 rounded-3xl border border-border/50 animate-in fade-in slide-in-from-top-2 duration-300">
            {/* انتخاب ستاره فقط برای نظر اصلی است، نه ریپلای */}
            {!parentId && (
                <div className="flex items-center gap-2 mb-4">
                    <span className="text-sm font-bold">امتیاز شما:</span>
                    <div className="flex flex-row-reverse justify-end">
                        {[5, 4, 3, 2, 1].map((star) => (
                            <button
                                key={star}
                                type="button"
                                onClick={() => setRating(star)}
                                className="p-1 focus:outline-none group"
                            >
                                <Star className={`w-6 h-6 transition-colors ${rating >= star ? "fill-yellow-400 text-yellow-400" : "text-border group-hover:text-yellow-400/50"}`} />
                            </button>
                        ))}
                    </div>
                </div>
            )}

            <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={parentId ? "پاسخ خود را بنویسید..." : "نظر خود را درباره این محصول بنویسید..."}
                className="w-full bg-background border border-border/60 rounded-2xl p-4 text-sm outline-none focus:border-primary transition-colors resize-none h-32"
                required
            />

            <div className="flex items-center justify-between mt-4">
                {parentId ? (
                    <button type="button" onClick={() => setReplyingTo(null)} className="text-sm text-foreground/60 hover:text-destructive">
                        انصراف
                    </button>
                ) : (
                    <div></div> // فضای خالی برای تراز شدن دکمه ثبت
                )}
                <button
                    type="submit"
                    disabled={isSubmitting || !comment.trim()}
                    className="bg-primary text-primary-foreground px-6 py-2.5 rounded-xl text-sm font-bold hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                    {isSubmitting ? "در حال ثبت..." : (parentId ? "ثبت پاسخ" : "ثبت نظر")}
                </button>
            </div>
        </form>
    );

    return (
        <div className="space-y-8">
            {/* پیام سیستم */}
            {message && (
                <div className={`p-4 rounded-xl text-sm font-bold ${message.type === "success" ? "bg-green-500/10 text-green-600" : "bg-red-500/10 text-red-600"}`}>
                    {message.text}
                </div>
            )}

            {/* بخش ثبت نظر اصلی */}
            {!session?.user ? (
                <div className="bg-secondary/10 p-6 rounded-3xl border border-border/50 text-center">
                    <MessageSquare className="w-10 h-10 mx-auto mb-3 text-primary/50" />
                    <h3 className="font-bold text-foreground mb-2">برای ثبت نظر وارد شوید</h3>
                    <p className="text-sm text-foreground/60 mb-4">جهت ثبت نظر و یا پرسش درباره این محصول، ابتدا وارد حساب کاربری خود شوید.</p>
                    <Link href="/login" className="inline-block bg-primary text-primary-foreground px-6 py-2.5 rounded-xl text-sm font-bold">
                        ورود به حساب کاربری
                    </Link>
                </div>
            ) : (
                replyingTo === null && renderForm(null)
            )}

            {/* لیست نظرات */}
            {isLoading ? (
                <div className="text-center text-sm text-foreground/50 py-10">در حال دریافت نظرات...</div>
            ) : reviews.length === 0 ? (
                <div className="text-center text-sm text-foreground/50 py-10 border border-dashed border-border/50 rounded-3xl">
                    هنوز نظری برای این محصول ثبت نشده است. اولین نفر باشید!
                </div>
            ) : (
                <div className="space-y-6">
                    {reviews.map((review) => (
                        <div key={review.id} className="bg-card p-5 sm:p-6 rounded-3xl border border-border/50 shadow-sm space-y-4">

                            {/* هدر نظر (اطلاعات کاربر و تاریخ) */}
                            <div className="flex items-start justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-secondary/10 rounded-full flex items-center justify-center shrink-0">
                                        <User className="w-5 h-5 text-foreground/50" />
                                    </div>
                                    <div>
                                        <div className="font-bold text-sm flex flex-wrap items-center gap-2">
                                            {review.user.name || "کاربر سایت"}
                                            {review.user.role === "ADMIN" && (
                                                <span className="bg-primary/10 text-primary text-[10px] px-2 py-0.5 rounded-md flex items-center gap-1">
                                                    <ShieldCheck className="w-3 h-3" /> مدیر
                                                </span>
                                            )}
                                            {/* 🔥 این خط اضافه می‌شود: اگر تایید نشده بود، بج زرد رنگ نشان بده */}
                                            {review.isApproved === false && (
                                                <span className="bg-yellow-500/10 text-yellow-600 text-[10px] px-2 py-0.5 rounded-md border border-yellow-500/20 shadow-sm">
                                                    در انتظار تایید مدیریت
                                                </span>
                                            )}
                                        </div>
                                        <div className="text-xs text-foreground/50 mt-0.5">
                                            {new Date(review.createdAt).toLocaleDateString("fa-IR")}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex text-yellow-400">
                                    {[...Array(5)].map((_, i) => (
                                        <Star key={i} className={`w-4 h-4 ${i < review.rating ? "fill-current" : "text-border"}`} />
                                    ))}
                                </div>
                            </div>

                            {/* متن نظر */}
                            <p className="text-sm text-foreground/80 leading-loose whitespace-pre-wrap">
                                {review.comment}
                            </p>

                            {/* دکمه پاسخ */}
                            {session?.user && replyingTo !== review.id && (
                                <button
                                    onClick={() => { setReplyingTo(review.id); setComment(""); }}
                                    className="flex items-center gap-1 text-xs font-bold text-primary hover:opacity-80 transition-opacity"
                                >
                                    <CornerDownLeft className="w-4 h-4" /> پاسخ دادن
                                </button>
                            )}

                            {/* فرم پاسخ به این نظر */}
                            {replyingTo === review.id && (
                                <div className="mt-4 pt-4 border-t border-border/50">
                                    {renderForm(review.id)}
                                </div>
                            )}

                            {/* نمایش ریپلای‌ها */}
                            {review.replies?.length > 0 && (
                                <div className="mt-4 pr-4 sm:pr-8 border-r-2 border-border/50 space-y-4">
                                    {review.replies.map((reply) => (
                                        <div key={reply.id} className="bg-secondary/5 p-4 rounded-2xl relative">
                                            <div className="flex items-center gap-2 mb-2">
                                                <div className="font-bold text-xs flex flex-wrap items-center gap-2">
                                                    {reply.user.role === "ADMIN" ? (
                                                        <span className="bg-primary text-primary-foreground text-[10px] px-2 py-0.5 rounded-md flex items-center gap-1 shadow-sm">
                                                            <ShieldCheck className="w-3 h-3" /> پشتیبانی متین
                                                        </span>
                                                    ) : (
                                                        <>
                                                            <span>{reply.user.name || "کاربر سایت"}</span>
                                                            <span className="text-[10px] text-foreground/50">(پاسخ کاربر)</span>
                                                        </>
                                                    )}
                                                    {/* 🔥 این خط برای ریپلای‌های جدید کاربر اضافه می‌شود */}
                                                    {reply.isApproved === false && (
                                                        <span className="bg-yellow-500/10 text-yellow-600 text-[10px] px-2 py-0.5 rounded-md border border-yellow-500/20">
                                                            در انتظار تایید
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="text-[10px] text-foreground/50 mr-auto">
                                                    {new Date(reply.createdAt).toLocaleDateString("fa-IR")}
                                                </div>
                                            </div>
                                            <p className="text-sm text-foreground/80 leading-loose whitespace-pre-wrap">
                                                {reply.comment}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            )}

                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}