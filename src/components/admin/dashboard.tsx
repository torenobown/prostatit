"use client";

import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { publications } from "@/profiles/mock";
import { AdminLoading, useAdmin } from "./store";

export function Dashboard() {
  const { profiles, error, retry } = useAdmin();
  const published = profiles?.filter(({ publication }) => publication === "published") ?? [];
  const metrics = profiles ? [
    { count: profiles.length, label: "Всего анкет", href: "/admin/ankety" },
    { count: published.length, label: "Опубликовано", href: "/admin/ankety?publication=published" },
    { count: profiles.filter(({ publication }) => publication === "draft").length, label: "Черновики", href: "/admin/ankety?publication=draft" },
    { count: profiles.filter(({ publication }) => publication === "archived").length, label: "В архиве", href: "/admin/ankety?publication=archived" },
  ] : [];
  const newest = profiles ? [...profiles].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5) : [];

  return (
    <>
      <header className="admin-page-heading"><h1>Обзор</h1>
        <Link href="/admin/ankety/new" className="action primary"><Plus size={18} aria-hidden="true" />Новая анкета</Link>
      </header>
      {profiles ? <>
        <ul className="admin-metrics">
          {metrics.map(({ count, label, href }) => <li key={label}><Link href={href}>
            <span>{label}</span><strong>{count}</strong><ArrowRight size={18} aria-hidden="true" />
          </Link></li>)}
        </ul>
        <section className="admin-recent" aria-labelledby="latest-title">
          <div className="section-head"><h2 id="latest-title">Последние анкеты</h2><Link className="inline-action" href="/admin/ankety">Все анкеты <ArrowRight size={17} aria-hidden="true" /></Link></div>
          {newest.length ? <ul>
            {newest.map((profile) => <li key={profile.id}>
              <Link className="text-link" href={`/admin/ankety/${profile.id}`}>{profile.name}, {profile.age || "—"}</Link>
              <span>{publications[profile.publication]}</span>
            </li>)}
          </ul> : <p>Анкет пока нет.</p>}
        </section>
      </> : <AdminLoading error={error} retry={retry} />}
    </>
  );
}
