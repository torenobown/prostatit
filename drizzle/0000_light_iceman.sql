CREATE TYPE "public"."listing_kind" AS ENUM('service', 'product');--> statement-breakpoint
CREATE TYPE "public"."listing_status" AS ENUM('draft', 'published', 'archived');--> statement-breakpoint
CREATE TABLE "categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "categories_slug_unique" UNIQUE("slug"),
	CONSTRAINT "categories_slug_format" CHECK ("categories"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length("categories"."slug") <= 80)
);
--> statement-breakpoint
CREATE TABLE "cities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "cities_slug_unique" UNIQUE("slug"),
	CONSTRAINT "cities_slug_format" CHECK ("cities"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length("cities"."slug") <= 80),
	CONSTRAINT "cities_slug_reserved" CHECK ("cities"."slug" NOT IN ('listing', 'healthz', 'media', 'sitemaps'))
);
--> statement-breakpoint
CREATE TABLE "facet_values" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category_id" uuid NOT NULL,
	"facet_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "facet_values_facet_slug" UNIQUE("facet_id","slug"),
	CONSTRAINT "facet_values_category_id" UNIQUE("category_id","id"),
	CONSTRAINT "facet_values_slug_format" CHECK ("facet_values"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length("facet_values"."slug") <= 80)
);
--> statement-breakpoint
CREATE TABLE "facets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "facets_category_slug" UNIQUE("category_id","slug"),
	CONSTRAINT "facets_category_id" UNIQUE("category_id","id"),
	CONSTRAINT "facets_slug_format" CHECK ("facets"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length("facets"."slug") <= 80)
);
--> statement-breakpoint
CREATE TABLE "listing_facet_values" (
	"listing_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"value_id" uuid NOT NULL,
	CONSTRAINT "listing_facet_values_listing_id_value_id_pk" PRIMARY KEY("listing_id","value_id")
);
--> statement-breakpoint
CREATE TABLE "listing_images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"listing_id" uuid NOT NULL,
	"object_key" text NOT NULL,
	"alt" text NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "listing_images_order" UNIQUE("listing_id","position"),
	CONSTRAINT "listing_images_dimensions" CHECK ("listing_images"."width" > 0 AND "listing_images"."height" > 0),
	CONSTRAINT "listing_images_position" CHECK ("listing_images"."position" >= 0),
	CONSTRAINT "listing_images_alt" CHECK (length(btrim("listing_images"."alt")) > 0)
);
--> statement-breakpoint
CREATE TABLE "listing_tags" (
	"listing_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"tag_id" uuid NOT NULL,
	CONSTRAINT "listing_tags_listing_id_tag_id_pk" PRIMARY KEY("listing_id","tag_id")
);
--> statement-breakpoint
CREATE TABLE "listings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"city_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"kind" "listing_kind" DEFAULT 'service' NOT NULL,
	"status" "listing_status" DEFAULT 'draft' NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"price_minor" integer,
	"lat" double precision,
	"lng" double precision,
	"published_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "listings_city_slug" UNIQUE("city_id","slug"),
	CONSTRAINT "listings_category_id" UNIQUE("category_id","id"),
	CONSTRAINT "listings_slug_format" CHECK ("listings"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length("listings"."slug") <= 80),
	CONSTRAINT "listings_price_nonnegative" CHECK ("listings"."price_minor" >= 0),
	CONSTRAINT "listings_publication_date" CHECK ("listings"."status" <> 'published' OR "listings"."published_at" IS NOT NULL),
	CONSTRAINT "listings_geo_pair" CHECK (
    ("listings"."lat" IS NULL AND "listings"."lng" IS NULL) OR
    ("listings"."lat" IS NOT NULL AND "listings"."lng" IS NOT NULL
      AND "listings"."lat" BETWEEN -90 AND 90 AND "listings"."lng" BETWEEN -180 AND 180)
  )
);
--> statement-breakpoint
CREATE TABLE "tags" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "tags_category_slug" UNIQUE("category_id","slug"),
	CONSTRAINT "tags_category_id" UNIQUE("category_id","id"),
	CONSTRAINT "tags_slug_format" CHECK ("tags"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length("tags"."slug") <= 80)
);
--> statement-breakpoint
ALTER TABLE "facet_values" ADD CONSTRAINT "facet_values_category_id_facet_id_facets_category_id_id_fk" FOREIGN KEY ("category_id","facet_id") REFERENCES "public"."facets"("category_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "facets" ADD CONSTRAINT "facets_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listing_facet_values" ADD CONSTRAINT "listing_facet_values_category_id_listing_id_listings_category_id_id_fk" FOREIGN KEY ("category_id","listing_id") REFERENCES "public"."listings"("category_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listing_facet_values" ADD CONSTRAINT "listing_facet_values_category_id_value_id_facet_values_category_id_id_fk" FOREIGN KEY ("category_id","value_id") REFERENCES "public"."facet_values"("category_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listing_images" ADD CONSTRAINT "listing_images_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listing_tags" ADD CONSTRAINT "listing_tags_category_id_listing_id_listings_category_id_id_fk" FOREIGN KEY ("category_id","listing_id") REFERENCES "public"."listings"("category_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listing_tags" ADD CONSTRAINT "listing_tags_category_id_tag_id_tags_category_id_id_fk" FOREIGN KEY ("category_id","tag_id") REFERENCES "public"."tags"("category_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tags" ADD CONSTRAINT "tags_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "listing_facet_values_value" ON "listing_facet_values" USING btree ("value_id");--> statement-breakpoint
CREATE INDEX "listing_tags_tag" ON "listing_tags" USING btree ("tag_id");--> statement-breakpoint
CREATE INDEX "listings_published_id" ON "listings" USING btree ("id") WHERE "listings"."status" = 'published';--> statement-breakpoint
CREATE INDEX "listings_published_city_category" ON "listings" USING btree ("city_id","category_id") WHERE "listings"."status" = 'published';