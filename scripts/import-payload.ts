import { readFile } from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { getPayload, type BasePayload } from "payload";
import config from "../src/payload.config";
import { createDb, createPool } from "../src/db/connection";
import { catalogProfilePhotos, catalogProfiles, profileCatalog } from "../src/db/schema";
import type { ManagedImage, ManagedProfile } from "../src/cms/payload-types";
import type { Profile } from "../src/profiles/mock";

type OldPhoto = Profile["photos"][number];
type OldPhotoFile = { data: Buffer; mimetype: string; name: string; size: number };

async function mediaId(
  cms: BasePayload,
  photo: OldPhoto,
  source: (photo: OldPhoto) => Promise<OldPhotoFile>,
): Promise<ManagedImage["id"]> {
  const { docs: [existing] } = await cms.find({
    collection: "cms-media", where: { legacyKey: { equals: photo.src } }, limit: 1, overrideAccess: true,
  });
  if (existing) return existing.id;
  const file = await source(photo);
  const image = await cms.create({
    collection: "cms-media", data: { alt: photo.alt || "Фото анкеты", legacyKey: photo.src }, file, overrideAccess: true,
  });
  return image.id;
}

async function main() {
  const args = process.argv.slice(2);
  if (args.some((arg) => arg !== "--activate")) throw new Error("Usage: npm run cms:import -- [--activate]");
  const activate = args.includes("--activate");
  const pool = createPool();
  const cms = await getPayload({ config });
  try {
    const result = await createDb(pool).transaction(async (tx) => {
      const [state] = await tx.select().from(profileCatalog).where(eq(profileCatalog.id, 1)).for("update");
      if (!state) throw new Error("Run the catalog database migrations first");
      if (state.payloadActive) throw new Error("Payload is already the catalog source. No data was imported.");
      const rows = await tx.select().from(catalogProfiles);
      const legacyIds = new Set(rows.map(({ id }) => id));
      const { docs: copied } = await cms.find({
        collection: "profiles", pagination: false, limit: 0, depth: 0,
        where: { legacyId: { exists: true } }, overrideAccess: true,
      });
      if (copied.some(({ legacyId }) => legacyId && !legacyIds.has(legacyId))) {
        throw new Error("An imported profile was removed from the original catalog. Reconcile this in /cms before switching.");
      }
      const copiedByLegacyId = new Map(copied.map((doc) => [doc.legacyId, doc]));
      const seen = new Map<string, ManagedImage["id"]>();

      async function source({ src }: OldPhoto): Promise<OldPhotoFile> {
        const bundled = /^\/portraits\/([\w-]+\.webp)$/.exec(src);
        const stored = /^\/profile-media\/([0-9a-f]{64})\.webp$/.exec(src);
        if (bundled) {
          const name = bundled[1];
          const data = await readFile(path.resolve("public", "portraits", name));
          return { data, name, size: data.length, mimetype: "image/webp" };
        }
        if (stored) {
          const hash = stored[1];
          const [image] = await tx.select({ data: catalogProfilePhotos.contents }).from(catalogProfilePhotos)
            .where(eq(catalogProfilePhotos.hash, hash));
          if (image) return { data: image.data, name: `${hash}.webp`, size: image.data.length, mimetype: "image/webp" };
        }
        throw new Error("An original photo could not be read. The catalog was not switched.");
      }

      for (const { id, slug, publication, details } of rows) {
        const { photos: oldPhotos, coverId, rates, createdAt, ...rest } = details;
        const photos: NonNullable<ManagedProfile["photos"]> = [];
        for (const photo of oldPhotos) {
          let image = seen.get(photo.src);
          if (image === undefined) {
            image = await mediaId(cms, photo, source);
            seen.set(photo.src, image);
          }
          photos.push({ image, cover: coverId === photo.id });
        }
        const rubles = (minor: number | null) => minor === null ? null : minor / 100;
        const data = {
          ...rest, legacyId: id, slug, publication, photos, listedAt: createdAt,
          rates: rates.map(({ label, apartment, outcall }) => ({ label, apartment: rubles(apartment), outcall: rubles(outcall) })),
        };
        const existing = copiedByLegacyId.get(id);
        if (existing) {
          await cms.update({ collection: "profiles", id: existing.id, data, depth: 0, overrideAccess: true });
        } else {
          await cms.create({ collection: "profiles", data, depth: 0, overrideAccess: true });
        }
      }
      if (activate) {
        const imported = await cms.count({
          collection: "profiles", where: { legacyId: { exists: true } }, overrideAccess: true,
        });
        if (imported.totalDocs !== rows.length) throw new Error("Imported profile count does not match the original catalog");
        await tx.update(profileCatalog).set({ payloadActive: true }).where(eq(profileCatalog.id, 1));
      }
      return { profiles: rows.length, images: seen.size };
    });
    console.log(`Payload imported ${result.profiles} profiles and ${result.images} distinct images${activate ? " and is now the catalog source" : ""}.`);
  } finally {
    await Promise.all([cms.destroy(), pool.end()]);
  }
}

await main();
