export const indexName = "listings";
export const maxHits = 1_000;

export type ListingDocument = {
  id: string;
  slug: string;
  title: string;
  description: string;
  citySlug: string;
  cityName: string;
  categorySlug: string;
  categoryName: string;
  tags: string[];
  facetValues: string[];
  priceMinor: number | null;
  publishedAt: number;
  cover: { objectKey: string; alt: string } | null;
  _geo?: { lat: number; lng: number };
};

export const indexSettings = {
  searchableAttributes: ["title", "categoryName", "cityName", "description"],
  filterableAttributes: ["citySlug", "categorySlug", "tags", "facetValues", "priceMinor", "_geo"],
  sortableAttributes: ["publishedAt", "priceMinor", "id", "_geo"],
  rankingRules: [
    "sort", "words", "typo", "proximity", "attributeRank", "wordPosition", "exactness",
    "publishedAt:desc", "id:asc",
  ],
  displayedAttributes: [
    "id", "slug", "title", "citySlug", "cityName", "categoryName", "priceMinor", "cover",
  ],
  faceting: { maxValuesPerFacet: 100 },
  pagination: { maxTotalHits: maxHits },
};
