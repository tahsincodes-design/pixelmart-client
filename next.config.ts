import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  async rewrites() {
    const configuredInternalUrl =
      process.env.API_INTERNAL_URL ??
      (process.env.NODE_ENV === "development" ? "http://localhost:4000" : "");
    if (configuredInternalUrl.trim() === "") {
      throw new Error(
        "API_INTERNAL_URL must be set to the absolute http(s) origin of the Express API.",
      );
    }

    let apiOrigin: URL;
    try {
      apiOrigin = new URL(configuredInternalUrl);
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

    // Proxy both auth and REST traffic through the client origin in every
    // environment so Better Auth's SameSite=Lax cookie stays first-party.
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
