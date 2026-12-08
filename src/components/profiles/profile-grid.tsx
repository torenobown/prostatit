import { ArrowUpRight, MapPin, Phone } from "lucide-react";
import { formatPhone, normalizePhone, profileTariffs } from "@/profiles/format";
import { formats, services, type Profile } from "@/profiles/mock";
import { CardCarousel } from "./card-carousel";
import { RateList } from "./rate-list";

export type ProfileCardData = Pick<Profile, "id" | "slug" | "name" | "age" | "district" | "landmark" |
  "formats" | "services" | "photos" | "coverId" | "rates" | "phone">;

export function ProfileGrid({ profiles, priority = false }: { profiles: ProfileCardData[]; priority?: boolean }) {
  return (
    <ul className="profile-grid">
      {profiles.map((profile, index) => <li key={profile.id}><ProfileCard profile={profile} priority={priority && index === 0} /></li>)}
    </ul>
  );
}

export function ProfileCard({ profile, priority }: { profile: ProfileCardData; priority?: boolean }) {
  const tariffs = profileTariffs(profile);
  const phone = normalizePhone(profile.phone);
  const phoneLabel = formatPhone(phone);
  return (
    <article className="profile-card">
      <CardCarousel photos={profile.photos} coverId={profile.coverId} priority={priority}
        href={`/anketa/${profile.slug}`} label={`Анкета — ${profile.name}, ${profile.age}`}>
        <div className="profile-card-title">
          <h3>{profile.name}, {profile.age}</h3>
          <ArrowUpRight className="profile-arrow" size={18} aria-hidden="true" />
        </div>
        <p className="profile-landmark"><MapPin aria-hidden="true" size={14} /><span>{profile.district} · {profile.landmark}</span></p>
      </CardCarousel>
      {phone ? <a className="profile-card-phone" href={`tel:${phone}`} aria-label={`Позвонить: ${phoneLabel}`}>
        <Phone size={17} aria-hidden="true" /><span>{phoneLabel}</span>
      </a> : null}
      {tariffs.length ? (
        <div className="profile-card-rates">
          {tariffs.map(({ format, rates }) => <div key={format}>
            <h4>{formats[format]}</h4>
            <RateList format={format} rates={rates} />
          </div>)}
        </div>
      ) : <p className="profile-card-rate-note">Цена по запросу</p>}
      {profile.services.length ? <ul className="tag-row profile-card-services" aria-label="Услуги">
        {profile.services.slice(0, 3).map((service) => <li key={service}>{services[service]}</li>)}
      </ul> : null}
    </article>
  );
}

