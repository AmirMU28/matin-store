import { db } from "@/lib/db";

export const getAllProducts = async () => {
    return await db.product.findMany({
        include: {
            images: {
                orderBy: { isMain: "desc" } // عکس اصلی همیشه اول باشد
            }
        },
        orderBy: { createdAt: "desc" }
    });
};

export const getProductById = async (id: string) => {
    return await db.product.findUnique({
        where: { id, isArchived: false },
        include: { images: true }
    });
};