"use client";

import WishlistProvider from "@/components/storefront/WishlistProvider";
import { SessionProvider } from "next-auth/react";

export default function AuthProvider({ children }: { children: React.ReactNode }) {
    return <SessionProvider><WishlistProvider>{children}</WishlistProvider></SessionProvider>;
}