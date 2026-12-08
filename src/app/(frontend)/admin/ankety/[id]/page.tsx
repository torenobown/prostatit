import { ProfileEditor } from "@/components/admin/profile-editor";

export default async function EditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProfileEditor id={id} />;
}
