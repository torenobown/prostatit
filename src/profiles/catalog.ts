import { formats, services, type Profile } from "./mock";
import { startingRate } from "./format";

export type CatalogProfile = Pick<Profile,
  "id" | "slug" | "name" | "age" | "district" | "landmark" | "formats" | "services" |
  "photos" | "coverId" | "rates" | "phone" | "createdAt"
>;
export const districtGroups = [
  { title: "Центральный", districts: ["Центр", "Вокзальный"] },
  { title: "Западный (Октябрьский)", districts: ["Юго-Западный"] },
  { title: "Южный", districts: ["Харьковская гора"] },
  { title: "Восточный", districts: ["Крейда", "Левобережье"] },
  { title: "Восточная и Западная промзоны", districts: ["Восточная промзона", "Западная промзона"] },
  { title: "Корочанский", districts: ["Старый город"] },
  { title: "Свердловский", districts: ["Свердловский район"] },
] as const;
export const sorting = { newest: "Сначала новые", priceAsc: "Сначала дешевле", priceDesc: "Сначала дороже", age: "По возрасту" } as const;
export const pageSize = 8;
export const catalogPath = "/";

export type Filters = {
  q: string; districts: string[]; landmark: string; format: keyof typeof formats | "";
  service: keyof typeof services | "";
  ageFrom: string; ageTo: string; priceTo: string;
  sort: keyof typeof sorting; page: number;
};

export const initialFilters: Filters = {
  q: "", districts: [], landmark: "", format: "", service: "",
  ageFrom: "", ageTo: "", priceTo: "", sort: "newest", page: 1,
};

export function parseCatalogQuery(params: URLSearchParams): Filters {
  const text = (key: string) => (params.get(key) ?? "").trim().slice(0, 70);
  const numeric = (key: string, maximum: number) => {
    const raw = text(key);
    return /^\d{1,7}$/.test(raw) && Number(raw) <= maximum ? String(Number(raw)) : "";
  };
  const selected = <T extends object>(key: string, values: T): Extract<keyof T, string> | "" => {
    const value = params.get(key);
    return value !== null && Object.hasOwn(values, value) ? value as Extract<keyof T, string> : "";
  };
  return {
    q: text("q"),
    districts: [...new Set(params.getAll("district").map((value) => value.trim().slice(0, 70)).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, "ru")).slice(0, 16),
    landmark: text("landmark"),
    format: selected("format", formats), service: selected("service", services),
    ageFrom: numeric("ageFrom", 99), ageTo: numeric("ageTo", 99), priceTo: numeric("priceTo", 1_000_000),
    sort: selected("sort", sorting) || "newest", page: Math.max(1, Number(numeric("page", 100)) || 1),
  };
}

export function catalogQuery(filters: Filters) {
  const params = new URLSearchParams();
  for (const key of Object.keys(initialFilters) as Array<keyof Filters>) {
    if (key === "districts") {
      for (const district of filters.districts) params.append("district", district);
    } else if (filters[key] !== initialFilters[key]) params.set(key, String(filters[key]));
  }
  return params;
}

export function catalogUrl(filters: Filters) {
  const params = catalogQuery(filters);
  return params.size ? `${catalogPath}?${params}` : catalogPath;
}

export function filterProfiles<T extends CatalogProfile>(profiles: T[], filters: Filters) {
  const q = filters.q.toLocaleLowerCase("ru").replace(/ё/g, "е");
  return profiles.filter((profile) => {
    const price = startingRate(profile);
    return (!q || profile.name.toLocaleLowerCase("ru").replace(/ё/g, "е").includes(q))
      && (!filters.districts.length || filters.districts.includes(profile.district))
      && (!filters.landmark || profile.landmark === filters.landmark)
      && (!filters.format || profile.formats.includes(filters.format))
      && (!filters.service || profile.services.includes(filters.service))
      && (!filters.ageFrom || profile.age >= Number(filters.ageFrom))
      && (!filters.ageTo || profile.age <= Number(filters.ageTo))
      && (!filters.priceTo || (price !== null && price <= Number(filters.priceTo) * 100));
  }).sort((a, b) => {
    const date = b.createdAt.localeCompare(a.createdAt);
    if (filters.sort === "age") return a.age - b.age || date;
    if (filters.sort === "priceAsc" || filters.sort === "priceDesc") {
      const aPrice = startingRate(a);
      const bPrice = startingRate(b);
      if (aPrice === null || bPrice === null) return Number(aPrice === null) - Number(bPrice === null) || date;
      return (filters.sort === "priceAsc" ? aPrice - bPrice : bPrice - aPrice) || date;
    }
    return date;
  });
}
