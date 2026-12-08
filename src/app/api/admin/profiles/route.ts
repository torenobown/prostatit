import { isLocalAdmin, isLocalAdminWrite } from "@/profiles/admin-request";
import { CatalogWriteError, saveCatalogChange } from "@/profiles/admin-repository";
import { parseCatalogChange } from "@/profiles/admin-validation";
import { getAdminCatalog } from "@/profiles/repository";
import { usesPayload } from "@/cms/runtime";

const headers = { "Cache-Control": "no-store" };
const maxBytes = 32_000_000;

function failure(error: string, status: number) {
  return Response.json({ error }, { status, headers });
}

async function readJson(request: Request): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) throw new CatalogWriteError("Запрос пуст.", 400);
  const parts: Uint8Array[] = [];
  let bytes = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > maxBytes) {
      await reader.cancel();
      throw new CatalogWriteError("Запрос слишком большой. Сохраняйте фото меньшими партиями.", 413);
    }
    parts.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(parts, bytes).toString("utf8"));
  } catch {
    throw new CatalogWriteError("Не удалось прочитать данные анкеты.", 400);
  }
}

export async function GET(request: Request) {
  if (!isLocalAdmin(request)) return failure("Админка доступна с этого компьютера по localhost.", 403);
  try {
    if (await usesPayload()) return failure("Анкеты теперь редактируются в разделе /cms.", 410);
    return Response.json(await getAdminCatalog(), { headers });
  } catch (error) {
    console.error("Could not load profile catalog", error);
    return failure("Не удалось загрузить анкеты. Повторите попытку.", 500);
  }
}

export async function PATCH(request: Request) {
  if (!isLocalAdminWrite(request)) return failure("Откройте админку по localhost и повторите попытку.", 403);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return failure("Ожидаются данные анкеты в формате JSON.", 415);
  }
  if (Number(request.headers.get("content-length")) > maxBytes) {
    return failure("Запрос слишком большой. Сохраняйте фото меньшими партиями.", 413);
  }
  try {
    if (await usesPayload()) return failure("Анкеты теперь редактируются в разделе /cms.", 410);
    const change = parseCatalogChange(await readJson(request));
    if (!change) return failure("Проверьте данные анкеты и фотографии.", 422);
    return Response.json(await saveCatalogChange(change), { headers });
  } catch (error) {
    if (error instanceof CatalogWriteError) return failure(error.message, error.status);
    console.error("Could not save profile catalog", error);
    return failure("Изменения не сохранены. Повторите попытку.", 500);
  }
}
