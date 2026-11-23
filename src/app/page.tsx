import { connection } from "next/server";
import { pageMetadata, serializeJsonLd, siteUrl } from "@/lib/seo";
import { getStoreCategories, matchingCategoryPath } from "@/lib/store-categories";
import Hero from "@/components/home/Hero";
import Categories from "@/components/home/Categories";
import FeaturedProducts from "@/components/home/FeaturedProducts";

export const metadata = pageMetadata({
  title: "متین هوم | کالای خواب متین",
  description: "خرید روتختی، بالش، پتو و لوازم خواب از فروشگاه کالای خواب متین.",
  path: "/",
  image: "/images/hero-1.jpg",
});

const website = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  url: siteUrl("/"),
  name: "متین هوم",
  alternateName: "کالای خواب متین",
};

export default async function Home() {
  await connection();
  const categories = await getStoreCategories();
  const categoryLinks = ["حوله تن پوش", "بالش", "پتو"].map((name) => matchingCategoryPath(categories, name));
  return (
    <main className="min-h-screen pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(website) }}
      />
      <h1 className="sr-only">متین هوم، فروشگاه کالای خواب متین</h1>
      <Hero categoryLinks={categoryLinks} />
      <Categories />
      <FeaturedProducts />
    </main>
  );
}
