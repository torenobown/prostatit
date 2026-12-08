import { sql, type SQLWrapper } from "drizzle-orm";
import {
  boolean, check, customType, doublePrecision, foreignKey, index, integer, jsonb, pgEnum, pgTable,
  primaryKey, text, timestamp, unique, uuid,
} from "drizzle-orm/pg-core";
import type { Profile } from "@/profiles/mock";

const slugCheck = (column: SQLWrapper) => sql`${column} ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(${column}) <= 80`;

export const cities = pgTable("cities", {
  id: uuid().defaultRandom().primaryKey(),
  slug: text().notNull().unique(),
  name: text().notNull(),
}, (table) => [
  check("cities_slug_format", slugCheck(table.slug)),
  check("cities_slug_reserved", sql`${table.slug} NOT IN ('listing', 'healthz', 'media', 'sitemaps')`),
]);

export const categories = pgTable("categories", {
  id: uuid().defaultRandom().primaryKey(),
  slug: text().notNull().unique(),
  name: text().notNull(),
}, (table) => [check("categories_slug_format", slugCheck(table.slug))]);

export const tags = pgTable("tags", {
  id: uuid().defaultRandom().primaryKey(),
  categoryId: uuid("category_id").notNull().references(() => categories.id),
  slug: text().notNull(),
  name: text().notNull(),
}, (table) => [
  unique("tags_category_slug").on(table.categoryId, table.slug),
  unique("tags_category_id").on(table.categoryId, table.id),
  check("tags_slug_format", slugCheck(table.slug)),
]);

export const facets = pgTable("facets", {
  id: uuid().defaultRandom().primaryKey(),
  categoryId: uuid("category_id").notNull().references(() => categories.id),
  slug: text().notNull(),
  name: text().notNull(),
}, (table) => [
  unique("facets_category_slug").on(table.categoryId, table.slug),
  unique("facets_category_id").on(table.categoryId, table.id),
  check("facets_slug_format", slugCheck(table.slug)),
]);

export const facetValues = pgTable("facet_values", {
  id: uuid().defaultRandom().primaryKey(),
  categoryId: uuid("category_id").notNull(),
  facetId: uuid("facet_id").notNull(),
  slug: text().notNull(),
  name: text().notNull(),
}, (table) => [
  unique("facet_values_facet_slug").on(table.facetId, table.slug),
  unique("facet_values_category_id").on(table.categoryId, table.id),
  check("facet_values_slug_format", slugCheck(table.slug)),
  foreignKey({
    columns: [table.categoryId, table.facetId],
    foreignColumns: [facets.categoryId, facets.id],
  }).onDelete("cascade"),
]);

export const listingStatus = pgEnum("listing_status", ["draft", "published", "archived"]);
export const listingKind = pgEnum("listing_kind", ["service", "product"]);

export const listings = pgTable("listings", {
  id: uuid().defaultRandom().primaryKey(),
  cityId: uuid("city_id").notNull().references(() => cities.id),
  categoryId: uuid("category_id").notNull().references(() => categories.id),
  slug: text().notNull(),
  kind: listingKind().notNull().default("service"),
  status: listingStatus().notNull().default("draft"),
  title: text().notNull(),
  description: text().notNull(),
  priceMinor: integer("price_minor"),
  lat: doublePrecision(),
  lng: doublePrecision(),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  unique("listings_city_slug").on(table.cityId, table.slug),
  unique("listings_category_id").on(table.categoryId, table.id),
  index("listings_published_id").on(table.id).where(sql`${table.status} = 'published'`),
  index("listings_published_city_category").on(table.cityId, table.categoryId)
    .where(sql`${table.status} = 'published'`),
  check("listings_slug_format", slugCheck(table.slug)),
  check("listings_price_nonnegative", sql`${table.priceMinor} >= 0`),
  check("listings_publication_date", sql`${table.status} <> 'published' OR ${table.publishedAt} IS NOT NULL`),
  check("listings_geo_pair", sql`
    (${table.lat} IS NULL AND ${table.lng} IS NULL) OR
    (${table.lat} IS NOT NULL AND ${table.lng} IS NOT NULL
      AND ${table.lat} BETWEEN -90 AND 90 AND ${table.lng} BETWEEN -180 AND 180)
  `),
]);

export const listingTags = pgTable("listing_tags", {
  listingId: uuid("listing_id").notNull(),
  categoryId: uuid("category_id").notNull(),
  tagId: uuid("tag_id").notNull(),
}, (table) => [
  primaryKey({ columns: [table.listingId, table.tagId] }),
  index("listing_tags_tag").on(table.tagId),
  foreignKey({
    columns: [table.categoryId, table.listingId],
    foreignColumns: [listings.categoryId, listings.id],
  }).onDelete("cascade"),
  foreignKey({
    columns: [table.categoryId, table.tagId],
    foreignColumns: [tags.categoryId, tags.id],
  }).onDelete("cascade"),
]);

export const listingFacetValues = pgTable("listing_facet_values", {
  listingId: uuid("listing_id").notNull(),
  categoryId: uuid("category_id").notNull(),
  valueId: uuid("value_id").notNull(),
}, (table) => [
  primaryKey({ columns: [table.listingId, table.valueId] }),
  index("listing_facet_values_value").on(table.valueId),
  foreignKey({
    columns: [table.categoryId, table.listingId],
    foreignColumns: [listings.categoryId, listings.id],
  }).onDelete("cascade"),
  foreignKey({
    columns: [table.categoryId, table.valueId],
    foreignColumns: [facetValues.categoryId, facetValues.id],
  }).onDelete("cascade"),
]);

export const listingImages = pgTable("listing_images", {
  id: uuid().defaultRandom().primaryKey(),
  listingId: uuid("listing_id").notNull().references(() => listings.id, { onDelete: "cascade" }),
  objectKey: text("object_key").notNull(),
  alt: text().notNull(),
  width: integer().notNull(),
  height: integer().notNull(),
  position: integer().notNull(),
}, (table) => [
  unique("listing_images_order").on(table.listingId, table.position),
  check("listing_images_dimensions", sql`${table.width} > 0 AND ${table.height} > 0`),
  check("listing_images_position", sql`${table.position} >= 0`),
  check("listing_images_alt", sql`length(btrim(${table.alt})) > 0`),
]);

export const profileCatalog = pgTable("profile_catalog", {
  id: integer().primaryKey(),
  revision: integer().notNull().default(0),
  payloadActive: boolean("payload_active").notNull().default(false),
}, (table) => [check("profile_catalog_singleton", sql`${table.id} = 1`)]);

export const catalogProfiles = pgTable("catalog_profiles", {
  id: text().primaryKey(),
  slug: text().notNull().unique(),
  publication: text().$type<Profile["publication"]>().notNull(),
  details: jsonb().$type<Omit<Profile, "id" | "slug" | "publication">>().notNull(),
}, (table) => [
  check("catalog_profiles_slug_format", slugCheck(table.slug)),
  check("catalog_profiles_publication", sql`${table.publication} IN ('published', 'draft', 'archived')`),
  index("catalog_profiles_publication_index").on(table.publication),
]);

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

export const catalogProfilePhotos = pgTable("catalog_profile_photos", {
  hash: text().primaryKey(),
  contents: bytea().notNull(),
});
