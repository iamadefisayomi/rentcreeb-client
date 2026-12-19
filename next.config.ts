import path from "node:path";
import type { NextConfig } from "next";

// This folder is the website project (the mobile app's package-lock.json sits one level up).
const ROOT = path.resolve(__dirname);

const nextConfig: NextConfig = {
  poweredByHeader: false, // don't advertise the framework
  outputFileTracingRoot: ROOT,
  turbopack: { root: ROOT },
  // Security headers on every page and API route.
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" }, // no framing (clickjacking on payment / account pages)
        // Scripts only from this site (and Vercel's analytics): a script injected from any other server is refused.
        // Inline scripts stay allowed (Next.js streams them); 'unsafe-eval' only in development (hot reload needs it).
        { key: "Content-Security-Policy", value: `frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://checkout.paystack.com; object-src 'none'; script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""} https://va.vercel-scripts.com https://www.googletagmanager.com; script-src-attr 'none'; upgrade-insecure-requests` },
        // Pages can't be reached through window.opener by other sites; popups we open (Paystack, Google sign-in) still work.
        { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        // Camera for the NIN selfie, location for the map; nothing else.
        { key: "Permissions-Policy", value: "camera=(self), geolocation=(self), microphone=(), payment=(), usb=()" },
      ],
    }];
  },
   async redirects() {
    // The admin dashboard is served by the backend (app.rentcreeb.com/admin), not this website. Send
    // rentcreeb.com/admin there; browsers keep the #/section part across the redirect.
    const adminHost = (process.env.RENTCREEB_ADMIN_URL || 'https://app.rentcreeb.com/admin/').replace(/\/?$/, '/');
    return [
      { source: '/admin', destination: adminHost, permanent: false },
      { source: '/admin/:path*', destination: `${adminHost}:path*`, permanent: false },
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