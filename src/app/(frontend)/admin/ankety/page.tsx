import { ProfilesTable } from "@/components/admin/profiles-table";
import { publications, type Publication } from "@/profiles/mock";

export default async function AdminTablePage({ searchParams }: {
  searchParams: Promise<{ publication?: string }>;
}) {
  const params = await searchParams;
  const publication = params.publication && Object.hasOwn(publications, params.publication) ? params.publication as Publication : "";
  return <ProfilesTable key={publication} initialPublication={publication} />;
}
