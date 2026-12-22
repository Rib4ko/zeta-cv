import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["playwright"],
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
};

export default nextConfig;
