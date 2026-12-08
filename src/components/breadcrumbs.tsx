import Link from "next/link";
import { absoluteUrl } from "@/catalog/urls";
import { StructuredData } from "./structured-data";

export type Crumb = { name: string; path: string };

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  if (items.length < 2) return null;
  return (
    <nav aria-label="Хлебные крошки" className="mb-5 text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {items.map(({ name, path }, index) => (
          <li key={path} className="flex max-w-full items-center gap-2 wrap-anywhere">
            {index ? <span aria-hidden="true">/</span> : null}
            {index < items.length - 1
              ? <Link className="inline-flex min-h-8 items-center hover:underline" href={path}>{name}</Link>
              : <span aria-current="page">{name}</span>}
          </li>
        ))}
      </ol>
      <StructuredData value={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: items.map((item, index) => ({
          "@type": "ListItem", position: index + 1, name: item.name, item: absoluteUrl(item.path),
        })),
      }} />
    </nav>
  );
}
