import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "20mb",
      allowedOrigins: ["clinic.local", "*.local", "localhost:3000"],
    },
  },
};

export default nextConfig;
