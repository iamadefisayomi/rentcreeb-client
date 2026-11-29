import path from "node:path";
import type { NextConfig } from "next";

// This folder is the website project (the mobile app's package-lock.json sits one level up).
const ROOT = path.resolve(__dirname);

const nextConfig: NextConfig = {
  outputFileTracingRoot: ROOT,
  turbopack: { root: ROOT },
   async redirects() {
    return [
      {
        source: '/dashboard/tools',    
        destination: '/dashboard/tools/details', 
        permanent: true,
      },
      {
        source: '/dashboard/settings',    
        destination: '/dashboard/settings/notifications', 
        permanent: true,
      },
      {
        // The legal services page moved from /legal-assistance to /legal.
        source: '/legal-assistance',
        destination: '/legal',
        permanent: true,
      },
      {
        source: '/for-rent/property',    
        destination: '/for-rent', 
        permanent: true,
      },
    ];
  },
  images: {
    // Optimised copies (outside images like Unsplash) are kept for 30 days instead of re-made after a few hours.
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "storage.googleapis.com",
        pathname: "/rent-house-a2c71.appspot.com/**",
      },
    {
        protocol: "https",
        hostname: "ik.imagekit.io",
        pathname: "/rentcreeb/**",
      },
      {
        protocol: "https",
        hostname: "rentcreeb.b-cdn.net",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "50mb", // Increase limit (e.g., 10MB)
    },
    // nodeMiddleware: true
  },
};

export default nextConfig