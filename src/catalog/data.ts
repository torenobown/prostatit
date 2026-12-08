import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { cache } from "react";
import { getDb } from "@/db/runtime";
import { categories, cities, facets, facetValues, listings, listingImages, tags } from "@/db/schema";

export const getCity = cache(async (slug: string) => {
  const [city] = await getDb().select().from(cities).where(eq(cities.slug, slug)).limit(1);
  return city;
});

export const getCategory = cache(async (slug: string) => {
  const [category] = await getDb().select().from(categories).where(eq(categories.slug, slug)).limit(1);
  return category;
});

export const getTag = cache(async (categoryId: string, slug: string) => {
  const [tag] = await getDb().select().from(tags)
    .where(and(eq(tags.categoryId, categoryId), eq(tags.slug, slug))).limit(1);
  return tag;
});

export function allCities() {
  return getDb().select({ slug: cities.slug, name: cities.name }).from(cities).orderBy(asc(cities.name));
}

export function cityCategories(cityId: string) {
  return getDb().selectDistinct({ slug: categories.slug, name: categories.name })
    .from(listings).innerJoin(categories, eq(categories.id, listings.categoryId))
    .where(and(eq(listings.cityId, cityId), sql`${listings.status} = 'published'`)).orderBy(asc(categories.name));
}

export function categoryTags(categoryId: string) {
  return getDb().select({ slug: tags.slug, name: tags.name }).from(tags)
    .where(eq(tags.categoryId, categoryId)).orderBy(asc(tags.name));
}

export function categoryFacets(categoryId: string) {
  return getDb().select({
    slug: facets.slug, name: facets.name, option: facetValues.slug, label: facetValues.name,
  }).from(facets).innerJoin(facetValues, eq(facetValues.facetId, facets.id))
    .where(eq(facets.categoryId, categoryId)).orderBy(asc(facets.name), asc(facetValues.name));
}

export const getListing = cache(async (citySlug: string, slug: string) => {
  const [result] = await getDb().select({
    listing: listings,
    city: { slug: cities.slug, name: cities.name },
    category: { slug: categories.slug, name: categories.name },
  }).from(listings)
    .innerJoin(cities, eq(listings.cityId, cities.id))
    .innerJoin(categories, eq(listings.categoryId, categories.id))
    .where(and(eq(cities.slug, citySlug), eq(listings.slug, slug), eq(listings.status, "published")))
    .limit(1);
  return result;
});

export function getImages(listingId: string) {
  return getDb().select().from(listingImages).where(eq(listingImages.listingId, listingId))
    .orderBy(asc(listingImages.position));
}
