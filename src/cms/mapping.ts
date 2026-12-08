import type { ManagedImage, ManagedProfile } from "./payload-types";
import type { Profile, ProfilePhoto } from "../profiles/mock";

function minor(amount?: number | null) {
  return amount == null ? null : Math.round(amount * 100);
}

export function toCatalogProfile(
  row: Partial<ManagedProfile>,
  imageUrl: (image: ManagedImage) => string = (image) => image.url ?? "",
): Profile {
  const photos = (row.photos ?? []).flatMap<ProfilePhoto>(({ image, id }, index) => {
    if (image == null) return [];
    if (typeof image !== "object") return [{ id: id ?? String(image), src: "", alt: "", width: 0, height: 0 }];
    return [{
      id: id ?? String(image.id),
      src: imageUrl(image),
      alt: `${row.name ?? "Анкета"}, фото ${index + 1}`,
      width: image.width ?? 720,
      height: image.height ?? 900,
    }];
  });
  const cover = row.photos?.find((photo) => photo.cover);
  return {
    id: String(row.id ?? ""),
    slug: row.slug ?? "",
    name: row.name ?? "",
    age: row.age ?? 0,
    district: row.district ?? "",
    landmark: row.landmark ?? "",
    height: row.height ?? 0,
    weight: row.weight ?? 0,
    measurements: row.measurements ?? "",
    hair: row.hair ?? "",
    tattoos: row.tattoos ?? false,
    description: row.description ?? "",
    schedule: row.schedule ?? "",
    phone: row.phone ?? "",
    hairRemoval: row.hairRemoval ?? undefined,
    publication: row.publication ?? "draft",
    formats: row.formats ?? [],
    services: row.services ?? [],
    rates: (row.rates ?? []).map(({ id, label, apartment, outcall }, index) => ({
      id: id ?? String(index), label, apartment: minor(apartment), outcall: minor(outcall),
    })),
    photos,
    coverId: cover?.id ?? photos[0]?.id ?? "",
    createdAt: row.listedAt ?? row.createdAt ?? "",
  };
}
