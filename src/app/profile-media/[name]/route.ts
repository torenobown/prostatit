import { isLocalAdmin } from "@/profiles/admin-request";
import { getStoredPhoto } from "@/profiles/admin-repository";
import { storedPhoto } from "@/profiles/admin-validation";
import { usesPayload } from "@/cms/runtime";

export async function GET(request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const hash = storedPhoto.exec(`/profile-media/${name}`)?.[1];
  if (!hash || await usesPayload()) return new Response(null, { status: 404 });
  const contents = await getStoredPhoto(hash, isLocalAdmin(request));
  if (!contents) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  return new Response(new Uint8Array(contents), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=60" },
  });
}
