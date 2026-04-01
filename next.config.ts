import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["bcryptjs", "bullmq", "ioredis", "cheerio"],
};

export default nextConfig;
