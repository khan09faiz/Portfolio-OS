import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/app-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/u/"],
      disallow: ["/api/", "/dashboard", "/portfolio/", "/settings", "/demo/"],
    },
    sitemap: appUrl("/sitemap.xml"),
  };
}
