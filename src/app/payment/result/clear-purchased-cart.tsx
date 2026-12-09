"use client";

import { useEffect } from "react";
import { cartSignature, paidCartKey, useCartStore } from "@/store/useCartStore";

export default function ClearPurchasedCart({ orderId }: { orderId: string }) {
    useEffect(() => {
        try {
            const stored = sessionStorage.getItem(paidCartKey);
            if (!stored) return;
            const cart = useCartStore.getState();
            if (stored === JSON.stringify([orderId, cartSignature(cart.items)])) {
                sessionStorage.removeItem(paidCartKey);
                cart.clearCart();
            }
        } catch {
            // Browsers may disable session storage. Payment is already recorded.
        }
    }, [orderId]);
    return null;
}
