import { notFound, permanentRedirect } from "next/navigation";
import Link from "next/link";
import ProductCard from "@/components/storefront/ProductCard";
import { findExplore, findLegacyExplorePath } from "@/lib/explore";
import { breadcrumbSchema, detailPath, pageMetadata, serializeJsonLd } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

async function resolveExplore(slug: string) {
    const result = await findExplore(slug);
    if (result) return result;
    const legacyPath = await findLegacyExplorePath(slug);
    if (legacyPath) permanentRedirect(legacyPath);
    notFound();
}

export async function generateMetadata({ params }: Props) {
    const result = await resolveExplore((await params).slug);
    const name = `${result.category.name} ${result.size} ${result.material}`;
    return pageMetadata({
        title: `خرید ${name} | متین هوم`,
        description: `مدل‌های قابل سفارش ${name} را در فروشگاه متین هوم مقایسه کنید.`,
        path: result.path,
        image: result.products[0].images[0]?.url,
    });
}

export default async function ExplorePage({ params }: Props) {
    const { slug } = await params;
    const result = await resolveExplore(slug);
    const { category, size, material, path, products } = result;
    const name = `${category.name} ${size} ${material}`;
    const categoryPath = detailPath("category", category.slug);
    return (
        <main className="container mx-auto px-4 py-8">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema([
                { title: "دسته‌بندی‌ها", path: "/categories" },
                { title: category.name, path: categoryPath },
                { title: name, path },
            ])) }} />
            <Link href={categoryPath} className="mb-3 inline-block text-sm underline">{category.name}</Link>
            <h1 className="mb-2 text-3xl font-bold">خرید {name}</h1>
            <p className="mb-8 text-sm text-muted-foreground">مدل‌های قابل سفارش با این سایز و جنس</p>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {products.map((product) => <ProductCard key={product.id} product={product} exploreSlug={slug} />)}
            </div>
        </main>
    );
}
