// next.config.ts
// Replace your existing next.config.ts with this file.

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Allow images served from your own domain (for uploaded posters and avatars)
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "3000",
        pathname: "/uploads/**",
      },
      {
        protocol: "https",
        hostname: "**",
        pathname: "/uploads/**",
      },
    ],
  },
};

export default nextConfig;