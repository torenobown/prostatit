import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { eq } from "drizzle-orm";
import { getPayload } from "payload";
import { getDb } from "@/db/runtime";
import { profileCatalog } from "@/db/schema";
import { mediaUrl } from "@/catalog/media";
import { defaultSiteSettings } from "./defaults";
import { toCatalogProfile } from "./mapping";
import type { ManagedImage } from "./payload-types";

export const usesPayload = cache(async () => {
  await connection();
  const [catalog] = await getDb().select({ active: profileCatalog.payloadActive })
    .from(profileCatalog).where(eq(profileCatalog.id, 1));
  return catalog?.active ?? false;
});

async function cms() {
  const { default: config } = await import("@/payload.config");
  return getPayload({ config });
}

function imageUrl(image: ManagedImage) {
  if (!image.filename) return "";
  if (process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY) {
    return mediaUrl(`${image.prefix ?? "payload"}/${image.filename}`, image.width ?? 720, image.height ?? 900);
  }
  return `/api/cms/cms-media/file/${encodeURIComponent(image.filename)}`;
}

export async function publishedCmsProfiles(slug?: string) {
  const payload = await cms();
  const { docs } = await payload.find({
    collection: "profiles",
    depth: 1,
    pagination: false,
    limit: slug ? 1 : 0,
    overrideAccess: true,
    where: { publication: { equals: "published" }, ...(slug ? { slug: { equals: slug } } : {}) },
  });
  return docs.map((row) => toCatalogProfile(row, imageUrl));
}

export const getSiteSettings = cache(async () => {
  if (!(await usesPayload())) return defaultSiteSettings;
  const payload = await cms();
  const values = await payload.findGlobal({ slug: "site-settings", overrideAccess: true });
  return {
    brandName: values.brandName,
    agencyPhone: values.agencyPhone,
    schedule: values.schedule,
    catalogHeading: values.catalogHeading,
    seoTitle: values.seoTitle,
    seoDescription: values.seoDescription,
    contactsIntro: values.contactsIntro,
  };
});
