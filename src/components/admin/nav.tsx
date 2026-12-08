"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, LayoutDashboard, ListChecks } from "lucide-react";

export function AdminNav() {
  const path = usePathname();
  return (
    <nav className="admin-nav" aria-label="Разделы админки">
      <Link aria-current={path === "/admin" ? "page" : undefined} href="/admin"><LayoutDashboard size={17} aria-hidden="true" />Обзор</Link>
      <Link aria-current={path.startsWith("/admin/ankety") ? "page" : undefined} href="/admin/ankety"><ListChecks size={17} aria-hidden="true" />Анкеты</Link>
      <Link href="/" className="admin-public"><ArrowUpRight size={17} aria-hidden="true" />На сайт</Link>
    </nav>
  );
}
