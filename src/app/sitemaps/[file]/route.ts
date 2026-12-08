import { listingSitemapPage, xmlResponse } from "@/catalog/sitemap";
import { absoluteUrl, listingPath } from "@/catalog/urls";
import { getPublicProfiles } from "@/profiles/repository";
import { catalogPath } from "@/profiles/catalog";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const match = /^([1-9]\d{0,5})\.xml$/.exec(file);
  if (!match) return new Response(null, { status: 404 });

  const page = Number(match[1]);
  const [rows, profiles] = await Promise.all([listingSitemapPage(page), page === 1 ? getPublicProfiles() : []]);
  if (page > 1 && rows.length === 0) return new Response(null, { status: 404 });

  const entries = rows.map(({ city, slug, updatedAt }) =>
    `<url><loc>${absoluteUrl(listingPath(city, slug))}</loc><lastmod>${updatedAt.toISOString()}</lastmod></url>`);
  if (page === 1) entries.unshift(
    ...[catalogPath, "/contacts", ...profiles.map(({ slug }) => `/anketa/${slug}`)]
      .map((path) => `<url><loc>${absoluteUrl(path)}</loc></url>`),
  );
  return xmlResponse(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.join("")}</urlset>`);
}
