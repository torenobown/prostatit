import "server-only";
import { createHash } from "node:crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import sharp from "sharp";
import { getDb } from "@/db/runtime";
import { catalogProfilePhotos, catalogProfiles, profileCatalog } from "@/db/schema";
import { profileErrors } from "./editor";
import { profileRow } from "./persistence";
import { storedPhoto, type parseCatalogChange } from "./admin-validation";
import type { Profile, ProfilePhoto } from "./mock";

type CatalogChange = NonNullable<ReturnType<typeof parseCatalogChange>>;

export class CatalogWriteError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

function photoHashes(photos: ProfilePhoto[]) {
  return photos.flatMap(({ src }) => {
    const hash = storedPhoto.exec(src)?.[1];
    return hash ? [hash] : [];
  });
}

async function preparePhotos(profiles: Profile[]) {
  const uploads = new Map<string, Buffer>();
  const prepared = [];
  for (const profile of profiles) {
    const photos = [];
    for (const photo of profile.photos) {
      if (!photo.src.startsWith("data:")) {
        photos.push(photo);
        continue;
      }
      const input = Buffer.from(photo.src.slice("data:image/webp;base64,".length), "base64");
      try {
        const image = sharp(input, { limitInputPixels: 720 * 960 });
        const { format, width, height, pages } = await image.metadata();
        if (format !== "webp" || width !== photo.width || height !== photo.height || (pages ?? 1) !== 1) {
          throw new Error("Unsupported WebP");
        }
        const contents = await image.webp({ quality: 85 }).toBuffer();
        const hash = createHash("sha256").update(contents).digest("hex");
        uploads.set(hash, contents);
        photos.push({ ...photo, src: `/profile-media/${hash}.webp` });
      } catch {
        throw new CatalogWriteError("Одно из фото не удалось открыть. Загрузите его заново.", 422);
      }
    }
    prepared.push({ ...profile, photos });
  }
  return { prepared, uploads };
}

export async function saveCatalogChange({ revision, upsert, remove }: CatalogChange) {
  const { prepared, uploads } = await preparePhotos(upsert);
  const changedIds = [...prepared.map(({ id }) => id), ...remove];
  return getDb().transaction(async (tx) => {
    const [state] = await tx.update(profileCatalog)
      .set({ revision: sql`${profileCatalog.revision} + 1` })
      .where(and(eq(profileCatalog.id, 1), eq(profileCatalog.revision, revision), eq(profileCatalog.payloadActive, false))).returning();
    if (!state) throw new CatalogWriteError("Анкеты изменились в другой вкладке. Откройте редактор заново.", 409);

    const current = await tx.select({ id: catalogProfiles.id, slug: catalogProfiles.slug }).from(catalogProfiles);
    const changed = new Set(changedIds);
    const slugs = new Set(current.filter(({ id }) => !changed.has(id)).map(({ slug }) => slug));
    for (const profile of prepared) {
      const { slug, ...errors } = profileErrors(profile, []);
      if (slug || Object.keys(errors).length) {
        throw new CatalogWriteError(slug ?? Object.values(errors)[0], 422);
      }
      if (slugs.has(profile.slug)) throw new CatalogWriteError("Этот адрес анкеты уже занят.", 422);
      slugs.add(profile.slug);
    }

    if (uploads.size) {
      await tx.insert(catalogProfilePhotos).values([...uploads].map(([hash, contents]) => ({ hash, contents }))).onConflictDoNothing();
    }
    const wanted = [...new Set(prepared.flatMap(({ photos }) => photoHashes(photos)))];
    if (wanted.length) {
      const found = await tx.select({ hash: catalogProfilePhotos.hash }).from(catalogProfilePhotos)
        .where(inArray(catalogProfilePhotos.hash, wanted));
      if (found.length !== wanted.length) throw new CatalogWriteError("Часть фото недоступна. Загрузите их заново.", 422);
    }

    const removed = changedIds.length
      ? await tx.delete(catalogProfiles).where(inArray(catalogProfiles.id, changedIds)).returning({ details: catalogProfiles.details })
      : [];
    if (prepared.length) await tx.insert(catalogProfiles).values(prepared.map(profileRow));
    const unused = [...new Set(removed.flatMap(({ details }) => photoHashes(details.photos)))];
    if (unused.length) {
      await tx.delete(catalogProfilePhotos).where(and(inArray(catalogProfilePhotos.hash, unused), sql`NOT EXISTS (
        SELECT 1 FROM ${catalogProfiles} WHERE ${catalogProfiles.details}->'photos'
          @> jsonb_build_array(jsonb_build_object('src', '/profile-media/' || ${catalogProfilePhotos.hash} || '.webp'))
      )`));
    }
    return { revision: state.revision, upsert: prepared };
  });
}

export async function getStoredPhoto(hash: string, admin: boolean) {
  const visible = admin ? undefined : sql`EXISTS (
    SELECT 1 FROM ${catalogProfiles}
    WHERE ${catalogProfiles.publication} = 'published'
      AND ${catalogProfiles.details}->'photos' @> ${JSON.stringify([{ src: `/profile-media/${hash}.webp` }])}::jsonb
  )`;
  const [photo] = await getDb().select({ contents: catalogProfilePhotos.contents }).from(catalogProfilePhotos)
    .where(and(eq(catalogProfilePhotos.hash, hash), visible));
  return photo?.contents;
}
