import "server-only";

const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);

function requestSite(request: Request) {
  const host = request.headers.get("host");
  if (!host) return;
  const protocol = request.headers.get("x-forwarded-proto") ?? new URL(request.url).protocol.slice(0, -1);
  if (protocol !== "http" && protocol !== "https") return;
  try {
    const site = new URL(`${protocol}://${host}`);
    if (localHosts.has(site.hostname)) return site;
  } catch {
    return;
  }
}

export function isLocalAdmin(request: Request) {
  return Boolean(requestSite(request));
}

export function isLocalAdminWrite(request: Request) {
  const site = requestSite(request);
  return Boolean(site && request.headers.get("origin") === site.origin);
}
