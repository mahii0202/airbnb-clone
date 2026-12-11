import type { NextConfig } from "next";

const backend = process.env.BACKEND_URL ?? "http://localhost:8000";

const nextConfig: NextConfig = {
  // Proxy API calls to the backend. The browser only talks to this site, so the auth cookie
  // is first-party and no CORS setup is needed.
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${backend}/api/:path*` },
      // The API's interactive docs, served under this site's address too.
      { source: "/docs", destination: `${backend}/docs` },
      { source: "/openapi.json", destination: `${backend}/openapi.json` },
    ];
  },
  // Seed photos are already resized WebP files, so they're served as they are.
  images: { unoptimized: true },
  // Don't write tool-instruction files (AGENTS.md) into the project during `next dev`.
  agentRules: false,
  experimental: { agentUpgrade: false },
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
