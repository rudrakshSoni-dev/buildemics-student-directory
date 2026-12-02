import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    // Resume / project uploads go through a Server Action (Vercel caps bodies at 4.5 MB).
    serverActions: { bodySizeLimit: "4.5mb" },
  },
  async rewrites() {
    // Markdown twin of every profile for LLM agents: /students/<slug>.md
    return [{ source: "/students/:slug.md", destination: "/students/:slug/md" }];
  },
  async headers() {
    return [
      { source: "/llms.txt", headers: [{ key: "Content-Type", value: "text/plain; charset=utf-8" }] },
    ];
  },
};

export default nextConfig;
