import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MapPin } from "lucide-react";
import { absoluteUrl } from "@/catalog/urls";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ContactActions } from "@/components/profiles/contacts";
import { Gallery } from "@/components/profiles/gallery";
import { RateList } from "@/components/profiles/rate-list";
import { StructuredData } from "@/components/structured-data";
import { coverPhoto, profileTariffs, startingRate } from "@/profiles/format";
import { catalogPath } from "@/profiles/catalog";
import { formats, hairRemoval, services, type Profile } from "@/profiles/mock";
import { getPublicProfile } from "@/profiles/repository";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };
const slugPath = (slug: string) => `/anketa/${slug}`;

async function getProfile({ params }: Props) {
  const { slug } = await params;
  const profile = await getPublicProfile(slug);
  if (!profile) notFound();
  return profile;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const profile = await getProfile(props);
  const title = `${profile.name}, ${profile.age} — анкета и прайс, Белгород`;
  const url = absoluteUrl(slugPath(profile.slug));
  const photo = coverPhoto(profile);
  return {
    title, description: profile.description, alternates: { canonical: url },
    openGraph: { title, description: profile.description, url, images: photo ? [absoluteUrl(photo.src)] : [] },
  };
}

function Tariffs({ profile }: { profile: Profile }) {
  const sections = profileTariffs(profile);

  return (
    <div className="tariff-grid">
      {sections.length ? sections.map(({ format, rates }) => (
        <div className="tariff-card" key={format}>
          <h3>{formats[format]}</h3>
          <RateList format={format} rates={rates} />
        </div>
      )) : <p>Цены по запросу</p>}
    </div>
  );
}

export default async function ProfilePage(props: Props) {
  const profile = await getProfile(props);
  const price = startingRate(profile);
  const profileTitle = `${profile.name}, ${profile.age}`;

  return (
    <>
      <Breadcrumbs items={[
        { name: "Анкеты", path: catalogPath },
        { name: profileTitle, path: slugPath(profile.slug) },
      ]} />
      <header className="profile-heading">
        <h1 className="display-title">{profileTitle}</h1>
        <p><MapPin size={17} aria-hidden="true" />{profile.landmark} <span>·</span> {profile.district}</p>
      </header>
      <div className="profile-layout">
        <div className="profile-details">
          <div className="profile-intro">
            <Gallery photos={profile.photos} coverId={profile.coverId} />
            <div className="profile-overview">
              <section aria-labelledby="about-profile" className="detail-section">
                <h2 id="about-profile">Обо мне</h2><p>{profile.description}</p>
              </section>
              <section aria-labelledby="profile-parameters" className="detail-section">
                <h2 id="profile-parameters">Параметры</h2>
                <dl className="parameter-grid">
                  <div><dt>Рост</dt><dd>{profile.height} см</dd></div>
                  <div><dt>Вес</dt><dd>{profile.weight} кг</dd></div>
                  <div><dt>Параметры</dt><dd>{profile.measurements}</dd></div>
                  <div><dt>Волосы</dt><dd>{profile.hair}</dd></div>
                  <div><dt>Татуировки</dt><dd>{profile.tattoos ? "Есть" : "Нет"}</dd></div>
                  <div><dt>График</dt><dd>{profile.schedule}</dd></div>
                  {profile.hairRemoval ? <div><dt>Депиляция</dt><dd>{hairRemoval[profile.hairRemoval]}</dd></div> : null}
                </dl>
              </section>
            </div>
          </div>
          <section aria-labelledby="profile-services" className="detail-section">
            <h2 id="profile-services">Услуги</h2>
            <ul className="tag-row">
              {profile.services.map((service) => <li key={service}>{services[service]}</li>)}
            </ul>
          </section>
          <section aria-labelledby="profile-formats" className="detail-section">
            <h2 id="profile-formats">Форматы встреч</h2>
            <ul className="tag-row format-tags">
              {profile.formats.map((format) => <li key={format}>{formats[format]}</li>)}
            </ul>
          </section>
          <section aria-labelledby="profile-price" className="detail-section">
            <h2 id="profile-price">Тарифы</h2>
            <Tariffs profile={profile} />
          </section>
        </div>
        <ContactActions phone={profile.phone} schedule={profile.schedule} sticky />
      </div>
      <StructuredData value={{
        "@context": "https://schema.org", "@type": "Service",
        name: profileTitle, description: profile.description, url: absoluteUrl(slugPath(profile.slug)),
        areaServed: { "@type": "City", name: "Белгород" },
        image: profile.photos.map((photo) => absoluteUrl(photo.src)),
        ...(price === null ? {} : { offers: { "@type": "Offer", price: (price / 100).toFixed(2), priceCurrency: "RUB" } }),
      }} />
    </>
  );
}
