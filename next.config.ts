import type { NextConfig } from "next";
import path from "path";
const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins:["10.89.34.199"],
  experimental: {
    agentFeedback: true,
  },
 
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
        
      },
    },
  },
};

export default nextConfig;
