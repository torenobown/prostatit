import type { Metadata } from "next";
import { absoluteUrl, type Query } from "@/catalog/urls";
import { CatalogBrowser } from "@/components/profiles/catalog-browser";
import { StructuredData } from "@/components/structured-data";
import { catalogQuery, catalogUrl, filterProfiles, initialFilters, pageSize, parseCatalogQuery } from "@/profiles/catalog";
import { getPublicProfiles } from "@/profiles/repository";
import { getSiteSettings } from "@/cms/runtime";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Query> };

async function getFilters(props: Props) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(await props.searchParams)) {
    if (typeof value === "string") params.set(name, value);
    else if (Array.isArray(value)) for (const entry of value) params.append(name, entry);
  }
  return parseCatalogQuery(params);
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const [filters, profiles, settings] = await Promise.all([getFilters(props), getPublicProfiles(), getSiteSettings()]);
  const description = settings.seoDescription;
  const filtered = catalogQuery({ ...filters, page: 1 }).size > 0;
  const title = filters.q ? `Поиск «${filters.q}» · Белгород`
    : filters.page > 1 ? `Анкеты Белгорода · Страница ${filters.page}`
    : settings.seoTitle;
  const url = absoluteUrl(catalogUrl(filtered ? initialFilters : filters));
  return {
    title, description, alternates: { canonical: url },
    openGraph: { title, description, url, locale: "ru_RU", images: [absoluteUrl("/portraits/hero.webp")] },
    robots: { index: !filtered && filters.page <= Math.ceil(profiles.length / pageSize), follow: true },
  };
}

export default async function CatalogPage(props: Props) {
  const [filters, rows, settings] = await Promise.all([getFilters(props), getPublicProfiles(), getSiteSettings()]);
  const profiles = rows.map(({ id, slug, name, age, district, landmark, formats, services, coverId, rates, phone, createdAt, photos }) =>
    ({ id, slug, name, age, district, landmark, formats, services, coverId, rates, phone, createdAt, photos }));
  const options = {
    districts: [...new Set(profiles.map(({ district }) => district))].sort((a, b) => a.localeCompare(b, "ru")),
    landmarks: [...new Set(profiles.map(({ landmark }) => landmark))].sort((a, b) => a.localeCompare(b, "ru")),
  };
  const matched = filterProfiles(profiles, filters);
  const page = Math.min(filters.page, Math.max(1, Math.ceil(matched.length / pageSize)));
  const offset = (page - 1) * pageSize;
  return (
    <>
      <header className="catalog-title"><h1 className="display-title">{settings.catalogHeading}</h1></header>
      <CatalogBrowser key={catalogQuery(filters).toString()} profiles={profiles} options={options} initial={filters} />
      <StructuredData value={{
        "@context": "https://schema.org", "@type": "ItemList",
        itemListElement: matched.slice(offset, offset + pageSize).map((profile, index) => ({
          "@type": "ListItem", position: offset + index + 1, name: profile.name, url: absoluteUrl(`/anketa/${profile.slug}`),
        })),
      }} />
    </>
  );
}
