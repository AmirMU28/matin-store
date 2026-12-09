import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CartItem {
    id: string;
    productId: string;
    name: string;
    price: number;           // قیمت نهایی (با تخفیف)
    originalPrice: number;   // قیمت اصلی (بدون تخفیف) - جدید
    discountPercent: number; // درصد تخفیف - جدید
    quantity: number;
    image: string;
    variantName: string;
    stock: number;
}

export const paidCartKey = "matin-checkout-cart";

export function cartSignature(items: Pick<CartItem, "id" | "quantity">[]) {
    return JSON.stringify(items.map(({ id, quantity }) => [id, quantity]).sort());
}

interface CartStore {
    items: CartItem[];
    addItem: (item: CartItem) => void;
    removeItem: (id: string) => void;
    updateQuantity: (id: string, quantity: number) => void;
    clearCart: () => void;
    getTotalPrice: () => number;
    getTotalItems: () => number;
    getTotalSavings: () => number; // تابع جدید برای محاسبه سود
}

export const useCartStore = create<CartStore>()(
    persist(
        (set, get) => ({
            items: [],

            addItem: (newItem) => {
                set((state) => {
                    const existingItem = state.items.find((item) => item.id === newItem.id);
                    if (existingItem) {
                        const newQuantity = Math.min(existingItem.quantity + newItem.quantity, newItem.stock);
                        return {
                            items: state.items.map((item) =>
                                item.id === newItem.id ? { ...item, quantity: newQuantity } : item
                            ),
                        };
                    }
                    return { items: [...state.items, newItem] };
                });
            },

            removeItem: (id) => {
                set((state) => ({
                    items: state.items.filter((item) => item.id !== id),
                }));
            },

            updateQuantity: (id, quantity) => {
                set((state) => ({
                    items: state.items.map((item) =>
                        item.id === id ? { ...item, quantity: Math.max(1, quantity) } : item
                    ),
                }));
            },

            clearCart: () => set({ items: [] }),

            getTotalPrice: () => {
                return get().items.reduce((total, item) => total + item.price * item.quantity, 0);
            },

            getTotalItems: () => {
                return get().items.reduce((total, item) => total + item.quantity, 0);
            },

            // محاسبه مجموع سودی که مشتری در این خرید کرده است
            getTotalSavings: () => {
                return get().items.reduce((total, item) => {
                    const diff = item.originalPrice - item.price;
                    return total + (diff * item.quantity);
                }, 0);
            },
        }),
        {
            name: 'matin-cart-storage',
        }
    )
);
