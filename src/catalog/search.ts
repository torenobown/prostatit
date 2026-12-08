import "server-only";
import { cache } from "react";
import { meiliClient } from "@/search/client";
import { indexName, type ListingDocument } from "@/search/index";
import { pageSize, type Filters } from "./urls";

type Hit = Pick<ListingDocument, "id" | "slug" | "title" | "citySlug" | "cityName" | "categoryName" | "priceMinor" | "cover">;
type SearchResults = {
  hits: Hit[];
  totalHits: number;
  totalPages: number;
  facetDistribution: Record<string, Record<string, number>>;
};

export const searchCatalog = cache(async (
  city: string, category: string, tag: string, q: string, page: number,
  min: Filters["min"], max: Filters["max"], sort: Filters["sort"], facetsKey: string,
) => {
  const filter: string[] = [];
  if (city) filter.push(`citySlug = ${JSON.stringify(city)}`);
  if (category) filter.push(`categorySlug = ${JSON.stringify(category)}`);
  if (tag) filter.push(`tags = ${JSON.stringify(tag)}`);
  if (min !== undefined) filter.push(`priceMinor >= ${min * 100}`);
  if (max !== undefined) filter.push(`priceMinor <= ${max * 100}`);

  const groups = new Map<string, string[]>();
  for (const value of facetsKey.split(",").filter(Boolean)) {
    const name = value.split(":")[0];
    const siblings = groups.get(name) ?? [];
    siblings.push(JSON.stringify(value));
    groups.set(name, siblings);
  }
  for (const siblings of groups.values()) filter.push(`facetValues IN [${siblings.join(",")}]`);

  const ranking = sort === "price-asc" ? "priceMinor:asc"
    : sort === "price-desc" ? "priceMinor:desc"
    : sort === "newest" ? "publishedAt:desc" : undefined;
  const meili = meiliClient(process.env.MEILI_SEARCH_KEY);
  return meili<SearchResults>(`/indexes/${indexName}/search`, "POST", {
    q, filter, page, hitsPerPage: pageSize,
    sort: ranking ? [ranking, "id:asc"] : undefined,
    facets: category ? ["facetValues", "tags"] : [],
  });
});
