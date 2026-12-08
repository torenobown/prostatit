import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { usesPayload } from "@/cms/runtime";
import { AdminNav } from "@/components/admin/nav";
import { AdminStore } from "@/components/admin/store";
import "./admin.css";

export const metadata: Metadata = {
  title: "Админка",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (await usesPayload()) redirect("/cms");
  return (
    <AdminStore>
      <header className="admin-header"><div className="wrap">
        <Link className="line-logo" href="/admin" aria-label="Линия · Админка">Линия<span>.</span></Link>
        <span>Админка</span>
      </div></header>
      <div className="wrap admin-shell">
        <AdminNav />
        <main className="admin-main" id="content" tabIndex={-1}>{children}</main>
      </div>
    </AdminStore>
  );
}
