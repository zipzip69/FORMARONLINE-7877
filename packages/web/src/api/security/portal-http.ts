import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { getPortalAuth, portalEnabled, portalOrigins } from "../auth";

const endpoints = new Set(["POST /api/auth/sign-in/email", "POST /api/auth/two-factor/verify-totp", "POST /api/auth/sign-out", "GET /api/auth/get-session"]);
const cacheHeaders = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
function requestOrigin(request: Request) {
  const host = new URL(request.url).host;
  const origins = portalOrigins();
  if (host === process.env.FORMAR_PORTAL_PROXY_HOST && process.env.WEBSITE_URL) {
    return origins.find(origin => origin === new URL(process.env.WEBSITE_URL!).origin);
  }
  return origins.find(origin => new URL(origin).host === host);
}
function originMatches(request: Request, expected: string) {
  const sent = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  if (site === "cross-site" || site === "same-site") return false;
  if (sent === expected) return true;
  // The managed preview maps its public host to one fixed upstream host and rewrites
  // same-origin Origin headers. Do not accept arbitrary forwarded host/origin values.
  const upstream = process.env.FORMAR_PORTAL_PROXY_HOST;
  return !!upstream && new URL(request.url).host === upstream && sent === `https://${upstream}` && site === "same-origin";
}
function permits(request: Request, expected: string) {
  return request.headers.has("origin") ? originMatches(request, expected) : !["cross-site", "same-site"].includes(request.headers.get("sec-fetch-site") ?? "");
}

export function portalHttp() {
  const app = new Hono();
  for (const prefix of ["portal", "backoffice", "trainer"]) app.use(`/api/rpc/${prefix}/*`, async (c, next) => {
    const origin = requestOrigin(c.req.raw);
    if (c.req.method === "OPTIONS" || !origin || !permits(c.req.raw, origin)) return c.json({ code: "FORBIDDEN" }, 403, cacheHeaders);
    c.req.raw.headers.set("x-formar-portal-origin", origin);
    await next();
    for (const header of ["Access-Control-Allow-Origin", "Access-Control-Allow-Credentials", "Access-Control-Expose-Headers"]) c.res.headers.delete(header);
  });
  app.use("/api/rpc/backoffice/cms/pageSave", bodyLimit({maxSize: 950_000, onError: c => c.json({code:"PAYLOAD_TOO_LARGE"},413,cacheHeaders)}));
  app.all("/api/auth/*", async c => {
    const request = c.req.raw;
    const path = new URL(request.url).pathname;
    if (!portalEnabled() || !endpoints.has(`${request.method} ${path}`)) return c.json({ code: "NOT_FOUND" }, 404, cacheHeaders);
    const origin = requestOrigin(request);
    if (!origin || !permits(request, origin) || (request.method === "POST" && !originMatches(request, origin))) return c.json({ code: "FORBIDDEN" }, 403, cacheHeaders);
    try {
      const normalized = new Request(new URL(path + new URL(request.url).search, origin), request);
      if (normalized.headers.has("origin")) normalized.headers.set("origin", origin);
      const response = await (await getPortalAuth(origin)).handler(normalized);
      for (const [name, value] of Object.entries(cacheHeaders)) response.headers.set(name, value);
      return response;
    } catch {
      console.error("[formaronline] portal.auth_unavailable");
      return c.json({ code: "SERVICE_UNAVAILABLE" }, 503, cacheHeaders);
    }
  });
  return app;
}
