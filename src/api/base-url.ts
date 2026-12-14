/**
 * Absolute origin for Open Badges URLs. Assertions and badge classes must be
 * dereferenceable, so they cannot be relative.
 */
export function baseUrlFromRequest(request: Request): string {
  const url = new URL(request.url);
  const proto =
    request.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
  const host =
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host") ??
    url.host;
  return `${proto}://${host}`;
}

export function baseUrlFromHeaders(headers: Headers): string {
  const proto = headers.get("x-forwarded-proto") ?? "http";
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  return host ? `${proto}://${host}` : "http://localhost:3000";
}
