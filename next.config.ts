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
    return ["/admin/:path*", "/dashboard/:path*", "/cart/:path*", "/checkout/:path*", "/login/:path*", "/register/:path*", "/payment/:path*"].map((source) => ({
      source,
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    }));
  },
};

export default nextConfig;
