import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { agency } from "@/profiles/mock";
import { formatPhone, normalizePhone } from "@/profiles/format";
import { catalogPath } from "@/profiles/catalog";
import type { defaultSiteSettings } from "@/cms/defaults";

const links = [
  { href: catalogPath, name: "Анкеты" },
  { href: "/contacts", name: "Контакты" },
];

type SiteSettings = typeof defaultSiteSettings;

export function SiteHeader({ brandName }: Pick<SiteSettings, "brandName">) {
  return (
    <header className="site-header">
      <div className="wrap site-nav">
        <Link href="/" className="line-logo" aria-label={`${brandName} · Главная`}>{brandName}<span>.</span></Link>
        <nav className="primary-nav" aria-label="Основное меню">
          {links.map(({ href, name }) => <Link key={href} href={href}>{name}</Link>)}
        </nav>
        <span className="nav-location"><MapPin size={16} aria-hidden="true" />{agency.city}</span>
      </div>
    </header>
  );
}

export function SiteFooter({ brandName, agencyPhone, schedule }: Pick<SiteSettings, "brandName" | "agencyPhone" | "schedule">) {
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div>
          <Link href="/" className="line-logo" aria-label={`${brandName} · Главная`}>{brandName}<span>.</span></Link>
          <p>Белгород и область</p>
        </div>
        <nav aria-label="Разделы сайта">
          {links.map(({ href, name }) => <Link key={href} href={href}>{name}</Link>)}
        </nav>
        <div className="footer-contact">
          <a href={`tel:${normalizePhone(agencyPhone)}`}>{formatPhone(agencyPhone)}</a>
          <p>{schedule}</p>
        </div>
      </div>
      <div className="wrap footer-bottom">
        <span>© {brandName}</span>
        <Link href="/admin">Админка <ArrowUpRight size={14} aria-hidden="true" /></Link>
      </div>
    </footer>
  );
}
