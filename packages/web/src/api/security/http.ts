import { Hono } from "hono";
import { isPreview } from "../database/connection";

const maxContactBytes = 24 * 1024;
export function publicHttp(api: Hono, preview = isPreview, allowedOrigin = () => process.env.FORMAR_PUBLIC_ORIGIN) {
  const app = new Hono();
  app.use("/api/rpc/*", async (c, next) => {
    await next();
    c.header("Cache-Control", "no-store");
    c.header("X-Content-Type-Options", "nosniff");
  });
  app.use("/api/rpc/contact/submit", async (c, next) => {
    const request = c.req.raw;
    const origin = request.headers.get("origin");
    const site = request.headers.get("sec-fetch-site");
    // Production accepts browser submissions only from the explicit public origin.
    const accepted = preview() ? site === "same-origin" : !!origin && origin === allowedOrigin() && site !== "cross-site";
    if (request.method !== "POST" || !accepted) return c.json({ code: "FORBIDDEN" }, 403);
    const overflow = () => c.json({ code: "PAYLOAD_TOO_LARGE" }, 413);
    if (Number(request.headers.get("content-length")) > maxContactBytes) return overflow();
    const reader = request.body?.getReader();
    if (!reader) return c.json({ code: "BAD_REQUEST" }, 400);
    const bytes = new Uint8Array(maxContactBytes);
    let length = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (length + value.length > maxContactBytes) {
          void reader.cancel().catch(() => {});
          return overflow();
        }
        bytes.set(value, length);
        length += value.length;
      }
    } catch { return c.json({ code: "BAD_REQUEST" }, 400); }
    finally { reader.releaseLock(); }
    c.req.raw = new Request(request.url, { method: request.method, headers: request.headers, body: bytes.subarray(0,length) });
    return next();
  });
  return app.route("/", api);
}
