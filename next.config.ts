import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The development badge covers the buttons at the bottom of the screen on phones.
  devIndicators: false,
  serverExternalPackages: ["playwright"],
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
};

export default nextConfig;
