import "server-only";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { getDb } from "@/db/runtime";
import { catalogProfiles, profileCatalog } from "@/db/schema";
import { publishedCmsProfiles, usesPayload } from "@/cms/runtime";
import type { Profile } from "./mock";

type Row = typeof catalogProfiles.$inferSelect;

function fromRow({ id, slug, publication, details }: Row): Profile {
  return { ...details, id, slug, publication };
}

export async function getAdminCatalog() {
  return getDb().transaction(async (tx) => {
    const [state] = await tx.select().from(profileCatalog).where(eq(profileCatalog.id, 1));
    if (!state) throw new Error("Profile catalog has not been initialized");
    const rows = await tx.select().from(catalogProfiles);
    return { revision: state.revision, profiles: rows.map(fromRow) };
  }, { isolationLevel: "repeatable read", accessMode: "read only" });
}

export const getPublicProfiles = cache(async () => {
  if (await usesPayload()) return publishedCmsProfiles();
  const rows = await getDb().select().from(catalogProfiles).where(eq(catalogProfiles.publication, "published"));
  return rows.map(fromRow);
});

export const getPublicProfile = cache(async (slug: string) => {
  if (await usesPayload()) return (await publishedCmsProfiles(slug))[0];
  const [row] = await getDb().select().from(catalogProfiles).where(eq(catalogProfiles.slug, slug));
  if (row?.publication === "published") return fromRow(row);
});
