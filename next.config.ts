import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  serverExternalPackages: ["ffmpeg-static"],
  outputFileTracingIncludes: {
    "/api/admin/video-studio": ["./assets/ad/**/*", "./node_modules/ffmpeg-static/**/*"],
    "/api/admin/video-studio/*": ["./assets/ad/**/*", "./node_modules/ffmpeg-static/**/*"],
    "/api/admin/video-studio/*/media": ["./assets/ad/**/*", "./node_modules/ffmpeg-static/**/*"],
    "/api/admin/video-studio/*/step": ["./assets/ad/**/*", "./node_modules/ffmpeg-static/**/*"],
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.supabase.co", pathname: "/storage/v1/**" },
    ],
    formats: ["image/avif", "image/webp"],
  },
  async headers() {
    return [
      {
        // Filenames are content-hashed, so these can be cached indefinitely.
        source: "/images/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
