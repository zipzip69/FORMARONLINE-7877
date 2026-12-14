import { and, eq } from "drizzle-orm";
import { suspended } from "./database/backoffice-schema";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { twoFactor } from "better-auth/plugins";
import { account, session, twoFactor as factors, user, verification, portalMfaSessions } from "./database/portal-schema";
import { getDatabase, isTursoPreview } from "./database/connection";

export const portalEnabled = () => isTursoPreview() && process.env.FORMAR_INSTITUTION_TEST_ACTIVE === "1" && process.env.FORMAR_REMOTE_READY !== "1";
export const syntheticEmail = /^[a-z0-9.+_-]+@formaronline\.test$/i;
export function portalOrigins() {
  const origins: string[] = [];
  for (const value of [process.env.WEBSITE_URL, process.env.FORMAR_PORTAL_LOCAL_ORIGIN]) {
    if (!value) continue;
    const url = new URL(value);
    if (url.username || url.password || url.search || url.hash || url.pathname !== "/") throw new Error("Origem do portal inválida");
    if (url.protocol === "https:" || (url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))) origins.push(url.origin);
    else throw new Error("Origem do portal inválida");
  }
  return [...new Set(origins)];
}

export function makePortalAuth(db: Awaited<ReturnType<typeof getDatabase>>, origin: string, provisioning = false) {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("Segredo de autenticação em falta ou inválido");
  return betterAuth({
    appName: "FORMARONLINE", basePath: "/api/auth", baseURL: origin, secret,
    trustedOrigins: [origin],
    database: drizzleAdapter(db, { provider: "sqlite", schema: { account, session, twoFactor: factors, user, verification } }),
    logger: { disabled: true },
    emailAndPassword: { enabled: true, disableSignUp: !provisioning, minPasswordLength: 12, autoSignIn: false },
    user: { additionalFields: { role: { type: "string", required: false, defaultValue: "learner", input: provisioning, validator: { input: { "~standard": { version: 1, vendor: "formaronline", validate: (value: unknown) => value === "trainer" || value === "learner" ? { value } : { issues: [{ message: "Perfil inválido" }] } } } } } } },
    session: { expiresIn: 60 * 60 * 8, disableSessionRefresh: true, cookieCache: { enabled: false } },
    advanced: { useSecureCookies: origin.startsWith("https:"), cookiePrefix: "formaronline", defaultCookieAttributes: { sameSite: "strict" } },
    plugins: [twoFactor({ issuer: "FORMARONLINE", twoFactorCookieMaxAge: 180 })],
    rateLimit: { enabled: !provisioning, storage: "memory", window: 60, max: 60, customRules: {
      "/sign-in/email": { window: 60, max: 8 }, "/two-factor/verify-totp": { window: 60, max: 6 },
    } },
    hooks: {
      before: createAuthMiddleware(async ctx => {
        if (ctx.path === "/sign-in/email" && !syntheticEmail.test(String(ctx.body?.email ?? ""))) throw new APIError("UNAUTHORIZED", { message: "Credenciais inválidas" });
        if (ctx.path === "/sign-in/email" && !provisioning) {
          const email = String(ctx.body?.email ?? "").toLowerCase();
          const [blocked] = await db.select({ id: user.id }).from(user).innerJoin(suspended,and(eq(user.id,suspended.userId),eq(user.email,email)));
          if (blocked) throw new APIError("UNAUTHORIZED", { message: "Credenciais inválidas" });
        }
        if (ctx.path === "/two-factor/verify-totp" && ctx.body?.trustDevice) throw new APIError("BAD_REQUEST");
      }),
      after: createAuthMiddleware(async ctx => {
        if (!provisioning && ctx.path === "/two-factor/verify-totp" && ctx.context.newSession?.user.twoFactorEnabled === true) {
          await db.insert(portalMfaSessions).values({ sessionId: ctx.context.newSession.session.id });
        }
      }),
    },
  });
}

const instances = new Map<string, ReturnType<typeof makePortalAuth>>();
export async function getPortalAuth(origin: string) {
  const db = await getDatabase();
  let auth = instances.get(origin);
  if (!auth) { auth = makePortalAuth(db, origin); instances.set(origin, auth); }
  return auth;
}
