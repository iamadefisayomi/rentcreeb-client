import type { MetadataRoute } from "next";

/** /robots.txt: public pages are crawlable; accounts, payments, private documents and API routes are not. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/dashboard", "/tools", "/messages", "/transaction", "/d/", "/g/", "/s/", "/o/", "/optout", "/signin", "/signup", "/reset", "/admin", "/coming-soon", "/maintenance"],
    }],
    sitemap: "https://www.rentcreeb.com/sitemap.xml",
    host: "https://www.rentcreeb.com",
  };
}
