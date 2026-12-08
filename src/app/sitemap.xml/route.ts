import { publishedCount, sitemapPageSize, xmlResponse } from "@/catalog/sitemap";
import { absoluteUrl } from "@/catalog/urls";

export const dynamic = "force-dynamic";

export async function GET() {
  const count = await publishedCount();
  const pages = Math.max(1, Math.ceil(count / sitemapPageSize));
  const entries = Array.from({ length: pages }, (_, i) =>
    `<sitemap><loc>${absoluteUrl(`/sitemaps/${i + 1}.xml`)}</loc></sitemap>`);
  return xmlResponse(`<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.join("")}</sitemapindex>`);
}
