import { maxHits } from "@/search/index";

export type Query = Record<string, string | string[] | undefined>;
export const pageSize = 24;
export const maxPage = Math.ceil(maxHits / pageSize);
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isSlug(value: string) {
  return value.length <= 80 && slugPattern.test(value);
}

export function catalogPath(...segments: string[]) {
  return "/" + segments.map(encodeURIComponent).join("/");
}

export function listingPath(city: string, slug: string) {
  return catalogPath("listing", city, slug);
}

export function readFilters(query: Query, allowFacets: boolean) {
  const first = (value: Query[string]) => typeof value === "string" ? value : undefined;
  const amount = (value: Query[string]) => {
    const raw = first(value);
    if (!raw || !/^\d{1,8}$/.test(raw)) return undefined;
    return Math.min(Number(raw), 21_474_836);
  };
  const rawPage = first(query.page);
  const page = rawPage && /^[1-9]\d{0,2}$/.test(rawPage) ? Number(rawPage) : 1;
  const sort = first(query.sort);
  const values = allowFacets
    ? (Array.isArray(query.f) ? query.f : query.f ? [query.f] : []).slice(0, 40)
    : [];
  const facets = [...new Set(values.filter((value) => {
    const [facet, option, extra] = value.split(":");
    return option && extra === undefined && isSlug(facet) && isSlug(option);
  }))].sort().slice(0, 20);
  const min = amount(query.min);
  const max = amount(query.max);

  return {
    q: first(query.q)?.trim().slice(0, 160) ?? "",
    page,
    min,
    max,
    sort: sort === "newest" || sort === "price-asc" || sort === "price-desc" ? sort : undefined,
    facets,
  };
}

export type Filters = ReturnType<typeof readFilters>;

export function hasSecondaryFilters(filters: Filters) {
  return Boolean(filters.q || filters.facets.length || filters.sort || filters.min !== undefined || filters.max !== undefined);
}

export function catalogHref(path: string, filters: Filters, page: number) {
  const query = new URLSearchParams();
  if (filters.q) query.set("q", filters.q);
  if (filters.min !== undefined) query.set("min", String(filters.min));
  if (filters.max !== undefined) query.set("max", String(filters.max));
  if (filters.sort) query.set("sort", filters.sort);
  for (const facet of filters.facets) query.append("f", facet);
  if (page > 1) query.set("page", String(page));
  return query.size ? `${path}?${query}` : path;
}

export function siteOrigin() {
  return new URL(process.env.SITE_URL ?? "http://localhost:8080").origin;
}

export function absoluteUrl(path: string) {
  return new URL(path, siteOrigin()).href;
}
