import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page depends on the signed-in user and the language cookie
  // (<html lang dir>), so pages render per request.
  cacheComponents: false,
  poweredByHeader: false,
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
