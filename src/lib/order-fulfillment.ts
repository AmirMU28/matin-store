import { db } from "@/lib/db";
import { z } from "zod";

const shipmentSchema = z.object({
    carrier: z.string().trim().max(100),
    trackingCode: z.string().trim().max(100),
});

export async function updateOrderFulfillment(id: string, data: FormData) {
    const status = data.get("status");
    if (status !== "PROCESSING" && status !== "SHIPPED" && status !== "DELIVERED" && status !== "CANCELLED") {
        return { text: "وضعیت سفارش نامعتبر است.", error: true };
    }
    const shipment = shipmentSchema.safeParse({ carrier: data.get("carrier") ?? "", trackingCode: data.get("trackingCode") ?? "" });
    if (!shipment.success) return { text: "نام شرکت حمل یا کد رهگیری بیش از حد طولانی است.", error: true };

    return db.$transaction(async (tx) => {
        const eligible = status === "CANCELLED"
            ? { id, status: "PENDING" as const, refId: null }
            : { id, refId: { not: null } };
        const changed = await tx.order.updateMany({
            where: { ...eligible, AND: { status: { not: status } } },
            data: {
                status,
                ...(status === "SHIPPED" ? { carrier: shipment.data.carrier || null, trackingCode: shipment.data.trackingCode || null } : {}),
            },
        });
        if (changed.count) {
            await tx.orderEvent.create({ data: { orderId: id, status } });
            return { text: "وضعیت سفارش ذخیره شد." };
        }

        if (status === "SHIPPED") {
            const updated = await tx.order.updateMany({
                where: { ...eligible, status: "SHIPPED" },
                data: { carrier: shipment.data.carrier || null, trackingCode: shipment.data.trackingCode || null },
            });
            if (updated.count) return { text: "اطلاعات ارسال ذخیره شد." };
        }
        return { text: "تغییر وضعیت برای این سفارش امکان‌پذیر نیست.", error: true };
    });
}
