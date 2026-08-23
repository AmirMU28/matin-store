"use client";

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import { useState } from 'react';

export default function RichTextEditor({ name, defaultValue }: { name: string, defaultValue: string }) {
    // نگهداری محتوای HTML برای قرار دادن در اینپوت مخفی
    const [htmlContent, setHtmlContent] = useState(defaultValue);

    const editor = useEditor({
        extensions: [
            StarterKit,
            Link.configure({ openOnClick: false }),
        ],
        content: defaultValue,
        immediatelyRender: false,
        onUpdate: ({ editor }) => {
            setHtmlContent(editor.getHTML());
        },
    });

    if (!editor) return null;

    return (
        <div className="border border-border/50 rounded-xl bg-background flex flex-col overflow-hidden focus-within:border-primary focus-within:ring-1 focus-within:ring-primary transition-all">
            {/* اینپوت مخفی که دیتا را به Server Action تو می‌فرستد */}
            <input type="hidden" name={name} value={htmlContent} />

            <div className="flex gap-1 p-2 border-b border-border/50 bg-secondary/10 flex-wrap">
                <button
                    type="button"
                    onClick={() => editor.chain().focus().toggleBold().run()}
                    className={`px-3 py-1.5 rounded-lg text-sm font-bold transition-colors ${editor.isActive('bold') ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary text-foreground/80'}`}
                >
                    B
                </button>
                <button
                    type="button"
                    onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                    className={`px-3 py-1.5 rounded-lg text-sm font-bold transition-colors ${editor.isActive('heading', { level: 2 }) ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary text-foreground/80'}`}
                >
                    H2
                </button>
                <button
                    type="button"
                    onClick={() => {
                        const url = window.prompt('آدرس لینک را وارد کنید (مثلا /articles/slug یا https://...):');
                        if (url) editor.chain().focus().setLink({ href: url }).run();
                    }}
                    className={`px-3 py-1.5 rounded-lg text-sm font-bold transition-colors ${editor.isActive('link') ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary text-foreground/80'}`}
                >
                    Link
                </button>
                <button
                    type="button"
                    onClick={() => editor.chain().focus().unsetLink().run()}
                    disabled={!editor.isActive('link')}
                    className="px-3 py-1.5 rounded-lg text-sm font-bold transition-colors hover:bg-destructive/10 text-destructive disabled:opacity-30"
                >
                    حذف لینک
                </button>
            </div>

            <EditorContent
                editor={editor}
                className="p-4 min-h-[250px] outline-none prose prose-sm md:prose-base max-w-none dark:prose-invert prose-a:text-blue-600 prose-a:underline prose-a:underline-offset-4 hover:prose-a:text-blue-700"
            />
        </div>
    );
}