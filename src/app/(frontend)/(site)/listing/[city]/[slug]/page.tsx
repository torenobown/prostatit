import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getImages, getListing } from "@/catalog/data";
import { formatPrice } from "@/catalog/format";
import { mediaUrl } from "@/catalog/media";
import { absoluteUrl, catalogPath, isSlug, listingPath } from "@/catalog/urls";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ListingImage } from "@/components/listing-image";
import { StructuredData } from "@/components/structured-data";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ city: string; slug: string }> };

async function loadListing(props: Props) {
  const { city, slug } = await props.params;
  if (!isSlug(city) || !isSlug(slug)) notFound();
  const result = await getListing(city, slug);
  if (!result) notFound();
  return result;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { listing, city } = await loadListing(props);
  const title = `${listing.title} · ${city.name}`;
  const description = listing.description.replace(/\s+/gu, " ").trim().slice(0, 155);
  const canonical = absoluteUrl(listingPath(city.slug, listing.slug));
  return {
    title, description,
    alternates: { canonical },
    openGraph: { type: "website", title, description, url: canonical, locale: "ru_RU" },
  };
}

export default async function ListingPage(props: Props) {
  const { listing, city, category } = await loadListing(props);
  const images = await getImages(listing.id);
  const path = listingPath(city.slug, listing.slug);
  return (
    <>
      <Breadcrumbs items={[
        { name: "Каталог", path: "/" },
        { name: city.name, path: catalogPath(city.slug) },
        { name: category.name, path: catalogPath(city.slug, category.slug) },
        { name: listing.title, path },
      ]} />
      <article>
        <header className="mb-7 border-b border-line pb-6">
          <h1 className="text-3xl leading-tight font-bold tracking-tight wrap-anywhere sm:text-4xl">{listing.title}</h1>
          <p className="mt-2 text-muted">{city.name} · {category.name}</p>
          <p className="mt-4 text-xl font-semibold tabular-nums">{formatPrice(listing.priceMinor)}</p>
        </header>
        <div className={images.length > 0 ? "grid items-start gap-8 lg:grid-cols-2" : undefined}>
          <section aria-labelledby="description" className="min-w-0">
            <h2 id="description" className="mb-2 text-lg font-semibold">Описание</h2>
            <p className="max-w-[65ch] leading-relaxed wrap-anywhere whitespace-pre-wrap">{listing.description}</p>
          </section>
          {images.length > 0 ? (
            <ul aria-label="Фотографии объявления" className="grid gap-3">
              {images.map((image, index) => (
                <li key={image.id}><ListingImage image={image} eager={index === 0} sizes="(min-width: 1024px) 38rem, 100vw" /></li>
              ))}
            </ul>
          ) : null}
        </div>
      </article>
      <StructuredData value={{
        "@context": "https://schema.org", "@type": listing.kind === "product" ? "Product" : "Service",
        name: listing.title, description: listing.description, url: absoluteUrl(path),
        ...(images.length ? { image: images.map((image) => absoluteUrl(mediaUrl(image.objectKey, 960, 720))) } : {}),
        ...(listing.priceMinor === null ? {} : {
          offers: { "@type": "Offer", price: (listing.priceMinor / 100).toFixed(2), priceCurrency: "RUB" },
        }),
      }} />
    </>
  );
}
