import type { NextConfig } from "next";

// Static export: no server. All data lives in the browser (IndexedDB).
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
};

export default nextConfig;
