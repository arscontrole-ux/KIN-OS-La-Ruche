import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  // Paquets à chargement natif (bindings .node) — jamais bundlés par Turbopack.
  serverExternalPackages: ["kokoro-js", "onnxruntime-node", "phonemizer"],
};

export default nextConfig;
