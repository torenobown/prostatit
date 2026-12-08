export class MeiliError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}

export function meiliClient(key: string | undefined) {
  const origin = process.env.MEILI_HOST;
  if (!origin || !key) throw new Error("Meilisearch host and API key are required");

  return async function request<T>(path: string, method = "GET", data?: unknown): Promise<T> {
    const response = await fetch(new URL(path, origin), {
      method,
      body: data === undefined ? undefined : JSON.stringify(data),
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new MeiliError(response.status, error.code ?? "", `Meilisearch ${method} ${path}: ${error.message ?? response.status}`);
    }

    return response.json() as Promise<T>;
  };
}
