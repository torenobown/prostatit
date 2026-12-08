CREATE TABLE "catalog_profile_photos" (
	"hash" text PRIMARY KEY NOT NULL,
	"contents" "bytea" NOT NULL
);
--> statement-breakpoint
CREATE TABLE "catalog_profiles" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"publication" text NOT NULL,
	"details" jsonb NOT NULL,
	CONSTRAINT "catalog_profiles_slug_unique" UNIQUE("slug"),
	CONSTRAINT "catalog_profiles_slug_format" CHECK ("catalog_profiles"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length("catalog_profiles"."slug") <= 80),
	CONSTRAINT "catalog_profiles_publication" CHECK ("catalog_profiles"."publication" IN ('published', 'draft', 'archived'))
);
--> statement-breakpoint
CREATE TABLE "profile_catalog" (
	"id" integer PRIMARY KEY NOT NULL,
	"revision" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "profile_catalog_singleton" CHECK ("profile_catalog"."id" = 1)
);
--> statement-breakpoint
CREATE INDEX "catalog_profiles_publication_index" ON "catalog_profiles" USING btree ("publication");