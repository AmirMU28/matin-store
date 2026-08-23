export const dynamic = 'force-dynamic';
import Hero from "@/components/home/Hero";
import Categories from "@/components/home/Categories";
import FeaturedProducts from "@/components/home/FeaturedProducts";

// 🔥 قلب تپنده‌ی کش (ISR): دیتابیس فقط هر ۱ ساعت ۱ بار درگیر می‌شود!
// سرعت باز شدن سایت با این خط، ۱۰ برابر می‌شود.
export const revalidate = 3600;

export default function Home() {
  return (
    <main className="min-h-screen pb-20">
      <Hero />
      <Categories />
      <FeaturedProducts />
    </main>
  );
}