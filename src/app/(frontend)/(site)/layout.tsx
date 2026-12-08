import { SiteFooter, SiteHeader } from "@/components/profiles/site-chrome";
import { SiteMain } from "@/components/profiles/site-main";
import { getSiteSettings } from "@/cms/runtime";

export async function generateMetadata() {
  const { brandName, seoTitle } = await getSiteSettings();
  return { title: { default: seoTitle, template: `%s · ${brandName}` } };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSiteSettings();
  return (
    <>
      <SiteHeader brandName={settings.brandName} />
      <SiteMain>{children}</SiteMain>
      <SiteFooter brandName={settings.brandName} agencyPhone={settings.agencyPhone} schedule={settings.schedule} />
    </>
  );
}
