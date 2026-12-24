import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The development badge covers the buttons at the bottom of the screen on phones.
  devIndicators: false,
  poweredByHeader: false,
  serverExternalPackages: ["playwright-core", "@sparticuz/chromium"],
  // Read from disk while making a PDF, so the build can't see that they are needed.
  outputFileTracingIncludes: {
    "/api/export-pdf": ["./public/fonts/*.ttf", "./node_modules/@sparticuz/chromium/bin/*"],
  },
  // Videos, posts and tools live in this project too. None of them belong on the server.
  outputFileTracingExcludes: {
    "/*": ["./{brand,docs,etsy-widget,films,posts,reels,scripts,tests,video,video-*,videos}/**/*", "./public/video/**/*"],
  },
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
      ],
    },
    {
      source: "/fonts/:path*",
      headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
    },
  ],
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
};

export default nextConfig;
