import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/catalog/urls";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/healthz", "/admin", "/cms"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
