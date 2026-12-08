import type { Profile } from "./mock";

export function profileRow({ id, slug, publication, ...details }: Profile) {
  return { id, slug, publication, details };
}

export type AdminCatalog = { revision: number; profiles: Profile[] };
