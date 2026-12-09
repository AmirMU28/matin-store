/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  images: {
    qualities: [70, 75],
  },
  experimental: {
    serverActions: {
      // Allow the 5 MiB upload plus the rest of the multipart form.
      bodySizeLimit: "6mb",
    },
  },
  async headers() {
    const noindex = ["/admin/:path*", "/dashboard/:path*", "/cart/:path*", "/checkout/:path*", "/login/:path*", "/register/:path*", "/payment/:path*"].map((source) => ({
      source,
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    }));
    return [...noindex, ...["/checkout/:path*", "/payment/:path*", "/dashboard/orders/:path*", "/api/payment/:path*", "/api/checkout"].map((source) => ({
      source,
      headers: [
        { key: "Cache-Control", value: "private, no-store, max-age=0" },
        { key: "Referrer-Policy", value: "no-referrer" },
      ],
    }))];
  },
};

export default nextConfig;
