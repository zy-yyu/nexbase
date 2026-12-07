import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // 服务器上内存紧张，容器构建时跳过内置类型检查（CI 里已经跑过 tsc）。
  // 本机与 CI 构建仍然会检查，只有 SKIP_TYPE_CHECK=1 的镜像构建才跳过。
  typescript: {
    ignoreBuildErrors: process.env.SKIP_TYPE_CHECK === "1",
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
