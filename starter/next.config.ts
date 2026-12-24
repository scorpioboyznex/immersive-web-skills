import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The three.js chunk is dynamically imported behind the GPU gate;
  // keep it out of the shared first-load bundle.
  experimental: { optimizePackageImports: ["@react-three/drei"] },
};

export default nextConfig;
