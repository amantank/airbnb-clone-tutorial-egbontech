import type { NextConfig } from "next";

// Photos are served resized and as AVIF/WebP by the image optimiser instead of the original JPEGs.
const nextConfig: NextConfig = { images: { formats: ["image/avif", "image/webp"] } };

export default nextConfig;
