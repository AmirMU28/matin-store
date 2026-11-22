"use client";

import { useEffect, useState } from "react";

export default function AdminFeedback() {
    const [message, setMessage] = useState("");
    useEffect(() => {
        let timer: number | undefined;
        function show(event: Event) {
            setMessage((event as CustomEvent<string>).detail);
            window.clearTimeout(timer);
            timer = window.setTimeout(() => setMessage(""), 5000);
        }
        window.addEventListener("admin-feedback", show);
        return () => {
            window.removeEventListener("admin-feedback", show);
            window.clearTimeout(timer);
        };
    }, []);
    return <div role="status">{message && <p className="mb-4 rounded-xl bg-emerald-100 p-3 text-sm font-bold text-emerald-900">{message}</p>}</div>;
}
