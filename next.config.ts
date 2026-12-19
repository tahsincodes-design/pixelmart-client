import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  async rewrites() {
    if (process.env.NODE_ENV !== "development") return [];

    const apiInternalUrl =
      process.env.API_INTERNAL_URL ?? "http://localhost:4000";
    let apiOrigin: URL;
    try {
      apiOrigin = new URL(apiInternalUrl);
    } catch {
      throw new Error("API_INTERNAL_URL must be an absolute http(s) URL.");
    }

    if (
      (apiOrigin.protocol !== "http:" && apiOrigin.protocol !== "https:") ||
      apiOrigin.username !== "" ||
      apiOrigin.password !== "" ||
      apiOrigin.pathname !== "/" ||
      apiOrigin.search !== "" ||
      apiOrigin.hash !== ""
    ) {
      throw new Error("API_INTERNAL_URL must contain only an http(s) origin.");
    }

    return [
      {
        source: "/api/:path*",
        destination: `${apiOrigin.origin}/api/:path*`,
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
