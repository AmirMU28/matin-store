"use client";

import { useActionState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

export type ActionMessage = { text: string; error?: boolean } | null;

export default function AdminActionForm({ action, children, label, confirmation, danger, className, fieldsClassName, submitContainerClassName, submitClassName, announceSuccess }: {
    action: (data: FormData) => Promise<ActionMessage>;
    children: ReactNode;
    label: string;
    confirmation?: string;
    danger?: boolean;
    className?: string;
    fieldsClassName?: string;
    submitContainerClassName?: string;
    submitClassName?: string;
    announceSuccess?: boolean;
}) {
    const [message, submit, pending] = useActionState(async (_previous: ActionMessage, data: FormData) => {
        try {
            const result = await action(data);
            if (announceSuccess && result && !result.error) {
                window.dispatchEvent(new CustomEvent("admin-feedback", { detail: result.text }));
            }
            return result;
        } catch {
            return { text: "ذخیره تغییرات ناموفق بود. دوباره تلاش کنید.", error: true };
        }
    }, null);
    const submitButton = (
        <Button type="submit" size={submitClassName ? "default" : "sm"} variant={danger ? "destructive" : "default"} className={submitClassName} disabled={pending}>
            {pending ? "در حال انجام…" : label}
        </Button>
    );
    return (
        <form action={submit} className={className} onSubmit={(event) => {
            if (pending || (confirmation && !window.confirm(confirmation))) event.preventDefault();
        }}>
            <fieldset disabled={pending} className={`m-0 min-w-0 border-0 p-0 ${fieldsClassName ?? "flex flex-wrap items-end gap-3"}`}>
                {children}
                {submitContainerClassName ? <div className={submitContainerClassName}>{submitButton}</div> : submitButton}
            </fieldset>
            {message && (!announceSuccess || message.error) && <p role={message.error ? "alert" : "status"} className={message.error ? "mt-2 text-sm text-red-600" : "mt-2 text-sm text-green-700"}>{message.text}</p>}
        </form>
    );
}
