import "server-only";
import { formats, hairRemoval, publications, services, type Profile, type ProfilePhoto, type Rate } from "./mock";

const textFields = {
  id: 80, slug: 80, name: 50, district: 70, landmark: 70, measurements: 50, hair: 50,
  description: 2000, schedule: 70, phone: 30, coverId: 80, createdAt: 32,
} as const;
const numberFields = ["age", "height", "weight"] as const;
const encodedWebp = /^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/;
const bundledPhoto = /^\/portraits\/[a-z0-9-]+\.webp$/;
export const storedPhoto = /^\/profile-media\/([0-9a-f]{64})\.webp$/;

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function boundedText(value: unknown, length: number): value is string {
  return typeof value === "string" && value.length <= length && !value.includes("\0");
}

function identifier(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(value) && value.length <= 80;
}

function member(value: unknown, choices: object) {
  return typeof value === "string" && Object.hasOwn(choices, value);
}

function price(value: unknown) {
  return value === null || (typeof value === "number" && Number.isSafeInteger(value) && value > 0 && value <= 100_000_000);
}

function rate(value: unknown): value is Rate {
  return object(value) && identifier(value.id) && boundedText(value.label, 60)
    && price(value.apartment) && price(value.outcall);
}

function photo(value: unknown): value is ProfilePhoto {
  if (!object(value)) return false;
  const { id, src, alt, width, height } = value;
  return identifier(id) && boundedText(alt, 100) && typeof src === "string"
    && [360, 720].some((w) => width === w && (height === w * 4 / 3 || height === w * 5 / 4))
    && (bundledPhoto.test(src) || storedPhoto.test(src) || (src.length <= 2_000_000 && encodedWebp.test(src)));
}

function unique(values: string[]) {
  return new Set(values).size === values.length;
}

function profile(value: unknown): Profile | undefined {
  if (!object(value) || !identifier(value.id) || value.id === "new") return;
  if (!Object.entries(textFields).every(([key, length]) => boundedText(value[key], length))) return;
  if (!numberFields.every((key) => Number.isSafeInteger(value[key]) && Number(value[key]) >= 0)) return;
  if (typeof value.tattoos !== "boolean" || !member(value.publication, publications)) return;
  if (value.hairRemoval !== undefined && !member(value.hairRemoval, hairRemoval)) return;
  if (!Array.isArray(value.formats) || !value.formats.every((key) => member(key, formats)) || !unique(value.formats)) return;
  if (!Array.isArray(value.services) || !value.services.every((key) => member(key, services)) || !unique(value.services)) return;
  if (!Array.isArray(value.rates) || !value.rates.every(rate) || !unique(value.rates.map(({ id }) => id))) return;
  if (!Array.isArray(value.photos) || value.photos.length > 10 || !value.photos.every(photo) || !unique(value.photos.map(({ id }) => id))) return;
  if (value.photos.length ? !value.photos.some(({ id }) => id === value.coverId) : value.coverId !== "") return;
  if (typeof value.createdAt !== "string" || !Number.isFinite(Date.parse(value.createdAt))) return;
  const fields = [...Object.keys(textFields), ...numberFields, "tattoos", "publication", "hairRemoval", "formats", "services"];
  return {
    ...Object.fromEntries(fields.map((key) => [key, value[key]])),
    rates: value.rates.map(({ id, label, apartment, outcall }) => ({ id, label, apartment, outcall })),
    photos: value.photos.map(({ id, src, alt, width, height }) => ({ id, src, alt, width, height })),
  } as Profile;
}

export function parseCatalogChange(value: unknown) {
  if (!object(value) || typeof value.revision !== "number" || !Number.isSafeInteger(value.revision) || value.revision < 0
    || !Array.isArray(value.upsert) || !Array.isArray(value.remove) || !value.remove.every(identifier) || !unique(value.remove)) return;
  const upsert = value.upsert.map(profile);
  if (!upsert.every((entry): entry is Profile => Boolean(entry))) return;
  if (!unique([...upsert.map(({ id }) => id), ...value.remove])) return;
  return { revision: value.revision, remove: value.remove, upsert };
}
