import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { allCities, categoryFacets, categoryTags, cityCategories, getCategory, getCity, getTag } from "@/catalog/data";
import { formatPrice } from "@/catalog/format";
import { searchCatalog } from "@/catalog/search";
import {
  absoluteUrl, catalogHref, catalogPath, hasSecondaryFilters, isSlug, listingPath, maxPage, pageSize, readFilters, type Query,
} from "@/catalog/urls";
import { Breadcrumbs, type Crumb } from "@/components/breadcrumbs";
import { CatalogFilters } from "@/components/catalog-filters";
import { ListingImage } from "@/components/listing-image";
import { StructuredData } from "@/components/structured-data";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ scope: string[] }>; searchParams: Promise<Query> };
const catalogCrumb = { name: "Каталог", path: "/" };
const applicationRoutes = new Set(["anketa", "admin", "portraits", "contacts", "about", "catalog"]);

async function loadCatalog({ params, searchParams }: Props) {
  const [{ scope = [] }, query] = await Promise.all([params, searchParams]);
  if (scope.length > 3 || applicationRoutes.has(scope[0]) || !scope.every(isSlug)) notFound();

  const [citySlug, categorySlug, tagSlug] = scope;
  const filters = readFilters(query, Boolean(categorySlug));
  if (filters.page > maxPage) notFound();

  const [city, category] = await Promise.all([
    citySlug ? getCity(citySlug) : undefined,
    categorySlug ? getCategory(categorySlug) : undefined,
  ]);
  if ((citySlug && !city) || (categorySlug && !category)) notFound();

  const [tag, results] = await Promise.all([
    tagSlug && category ? getTag(category.id, tagSlug) : undefined,
    searchCatalog(citySlug ?? "", categorySlug ?? "", tagSlug ?? "", filters.q, filters.page,
      filters.min, filters.max, filters.sort, filters.facets.join(",")),
  ]);
  if ((tagSlug && !tag) || (filters.page > 1 && filters.page > results.totalPages)) notFound();

  const path = catalogPath(...scope);
  const crumbs: Crumb[] = [catalogCrumb];
  if (city && citySlug) crumbs.push({ name: city.name, path: catalogPath(citySlug) });
  if (category && citySlug) crumbs.push({ name: category.name, path: catalogPath(citySlug, category.slug) });
  if (tag) crumbs.push({ name: tag.name, path });

  const title = [...crumbs.slice(1)].reverse().map(({ name }) => name).join(" · ") || "Каталог объявлений";
  return { city, category, tag, filters, results, crumbs, path, title };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { title, path, filters, results } = await loadCatalog(props);
  const filtered = hasSecondaryFilters(filters);
  const pageTitle = [
    filters.q ? `«${filters.q}»` : undefined,
    title,
    filters.page > 1 ? `Страница ${filters.page}` : undefined,
  ].filter(Boolean).join(" · ");
  const description = `${pageTitle}. Объявления с поиском по городам, категориям и цене.`;
  const canonical = absoluteUrl(filtered ? path : catalogHref(path, filters, filters.page));
  return {
    title: { absolute: pageTitle },
    description,
    alternates: { canonical },
    openGraph: { type: "website", title: pageTitle, description, url: canonical, locale: "ru_RU" },
    robots: { index: !filtered && results.totalHits >= (path === "/" ? 1 : 3), follow: true },
  };
}

export default async function CatalogPage(props: Props) {
  const { city, category, tag, filters, results, crumbs, path, title } = await loadCatalog(props);
  const [groups, options] = await Promise.all([
    !city ? allCities() : !category ? cityCategories(city.id) : tag ? [] : categoryTags(category.id),
    category ? categoryFacets(category.id) : [],
  ]);
  const groupLabel = !city ? "Города" : !category ? "Категории" : "Теги";
  const tagCounts = results.facetDistribution?.tags ?? {};
  const items = results.hits.map((hit) => ({ hit, href: listingPath(hit.citySlug, hit.slug) }));
  const filtered = hasSecondaryFilters(filters);

  return (
    <>
      <Breadcrumbs items={crumbs} />
      <h1 className="mb-6 text-3xl leading-tight font-bold tracking-tight wrap-anywhere sm:text-4xl">{title}</h1>
      {groups.length > 0 ? (
        <nav aria-label={groupLabel} className="mb-6 border-y border-line py-2">
          <ul className="flex flex-wrap gap-x-5 gap-y-1">
            {groups.map(({ slug, name }) => (
              <li key={slug}>
                <Link prefetch={false} href={path === "/" ? catalogPath(slug) : `${path}/${slug}`}
                  className="text-link inline-flex min-h-9 items-center gap-1 font-medium">
                  {name}
                  {category && tagCounts[slug] !== undefined
                    ? <span className="text-xs tabular-nums text-muted">({tagCounts[slug]})</span> : null}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      <div className="grid items-start gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-9">
        <CatalogFilters path={path} filters={filters} options={options} counts={results.facetDistribution?.facetValues ?? {}} />
        <section aria-labelledby="results-title" className="min-w-0">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="results-title" className="text-lg font-semibold">Объявления</h2>
            <p className="text-sm tabular-nums text-muted">Найдено: {results.totalHits.toLocaleString("ru-RU")}</p>
          </div>
          {items.length > 0 ? (
            <ul className="grid gap-x-5 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">
              {items.map(({ hit, href }, index) => (
                <li key={hit.id} className="min-w-0 border-b border-line pb-4">
                  <article>
                    {hit.cover
                      ? <ListingImage image={hit.cover} eager={index === 0} sizes="(min-width: 1280px) 18rem, (min-width: 640px) 45vw, 100vw" />
                      : null}
                    <p className="mt-2 text-sm text-muted wrap-anywhere">{hit.cityName} · {hit.categoryName}</p>
                    <h3 className="mt-1 text-lg leading-snug font-semibold wrap-anywhere">
                      <Link className="text-link" prefetch={false} href={href}>{hit.title}</Link>
                    </h3>
                    <p className="mt-2 font-semibold tabular-nums">{formatPrice(hit.priceMinor)}</p>
                  </article>
                </li>
              ))}
            </ul>
          ) : (
            <div className="border-y border-line py-8">
              <p className="font-semibold">{filtered ? "По заданным условиям ничего не найдено" : "Объявлений пока нет"}</p>
              {filtered ? <p className="mt-1 text-muted">Измените запрос или сбросьте фильтры.</p> : null}
            </div>
          )}
          {results.totalPages > 1 ? (
            <nav aria-label="Страницы каталога" className="mt-8 flex flex-wrap items-center gap-4 text-sm">
              {filters.page > 1 ? <Link className="text-link" href={catalogHref(path, filters, filters.page - 1)}>Назад</Link> : null}
              <span aria-current="page">Страница {filters.page} из {results.totalPages}</span>
              {filters.page < results.totalPages
                ? <Link className="text-link" href={catalogHref(path, filters, filters.page + 1)}>Дальше</Link> : null}
            </nav>
          ) : null}
          <StructuredData value={{
            "@context": "https://schema.org", "@type": "ItemList",
            itemListElement: items.map(({ hit, href }, index) => ({
              "@type": "ListItem", position: (filters.page - 1) * pageSize + index + 1,
              url: absoluteUrl(href), name: hit.title,
            })),
          }} />
        </section>
      </div>
    </>
  );
}
