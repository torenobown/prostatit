import "server-only";
import { asc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db/runtime";
import { cities, listings } from "@/db/schema";

export const sitemapPageSize = 1_000;
const published = sql`${listings.status} = 'published'`;

export async function publishedCount() {
  return getDb().$count(listings, published);
}

export function listingSitemapPage(page: number) {
  return getDb().select({ city: cities.slug, slug: listings.slug, updatedAt: listings.updatedAt })
    .from(listings).innerJoin(cities, eq(cities.id, listings.cityId))
    .where(published).orderBy(asc(listings.id))
    .limit(sitemapPageSize).offset((page - 1) * sitemapPageSize);
}

export function xmlResponse(body: string) {
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}`, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });
}
