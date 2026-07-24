/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Prisma & bcrypt run on the Node runtime only
  serverExternalPackages: ["@prisma/client", "prisma", "bcryptjs"],
  images: {
    remotePatterns: [
      // Roblox thumbnail CDN (avatar busts/headshots)
      { protocol: "https", hostname: "tr.rbxcdn.com" },
      { protocol: "https", hostname: "t0.rbxcdn.com" },
      { protocol: "https", hostname: "t1.rbxcdn.com" },
      { protocol: "https", hostname: "t2.rbxcdn.com" },
      { protocol: "https", hostname: "t3.rbxcdn.com" },
      { protocol: "https", hostname: "t4.rbxcdn.com" },
      { protocol: "https", hostname: "t5.rbxcdn.com" },
      { protocol: "https", hostname: "t6.rbxcdn.com" },
      { protocol: "https", hostname: "t7.rbxcdn.com" },
    ],
  },
  async headers() {
    // Baseline security headers applied to every response
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
