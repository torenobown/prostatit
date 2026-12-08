import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { absoluteUrl } from "@/catalog/urls";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ContactActions } from "@/components/profiles/contacts";
import { getSiteSettings } from "@/cms/runtime";
import { catalogPath } from "@/profiles/catalog";

export async function generateMetadata(): Promise<Metadata> {
  const { brandName, schedule } = await getSiteSettings();
  const description = `Контакты агентства «${brandName}» в Белгороде. Телефон, WhatsApp и Telegram. На связи ${schedule}.`;
  const url = absoluteUrl("/contacts");
  return { title: "Контакты", description, alternates: { canonical: url }, openGraph: { title: `Контакты · ${brandName}`, description, url } };
}

export default async function ContactsPage() {
  const settings = await getSiteSettings();
  return (
    <>
      <Breadcrumbs items={[{ name: "Главная", path: "/" }, { name: "Контакты", path: "/contacts" }]} />
      <div className="info-layout">
        <div className="info-copy">
          <h1 className="display-title">Контакты</h1>
          <p>{settings.contactsIntro}</p>
          <h2>Прямой номер в анкете</h2>
          <p>Если вы уже выбрали анкету, откройте её. Там есть телефон, мессенджеры и часы, когда девушка на связи.</p>
          <Link className="inline-action" href={catalogPath}>Открыть анкеты <ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
        <ContactActions phone={settings.agencyPhone} schedule={settings.schedule} title="Номер агентства" />
      </div>
    </>
  );
}
