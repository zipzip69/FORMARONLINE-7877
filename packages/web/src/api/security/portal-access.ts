import { ORPCError } from "@orpc/server";
import { eq } from "drizzle-orm";
import { base } from "../__core/app";
import { getPortalAuth, portalEnabled, portalOrigins, syntheticEmail } from "../auth";
import { getDatabase } from "../database/connection";
import { portalMfaSessions } from "../database/portal-schema";
import { suspended } from "../database/backoffice-schema";

export const signedIn = base.use(async ({ context, next }) => {
  const origin = context.headers.get("x-formar-portal-origin");
  if (!portalEnabled() || !origin || !portalOrigins().includes(origin) || !context.headers.has("cookie")) throw new ORPCError("UNAUTHORIZED");
  const auth = await getPortalAuth(origin);
  const access = await auth.api.getSession({ headers: context.headers });
  if (!access || !syntheticEmail.test(access.user.email)) throw new ORPCError("UNAUTHORIZED");
  const db = await getDatabase();
  if ((await db.select().from(suspended).where(eq(suspended.userId, access.user.id)))[0]) throw new ORPCError("UNAUTHORIZED");
  let role: "admin" | "learner" | "trainer";
  if (access.user.role === "admin") {
    if (!access.user.twoFactorEnabled || !(await db.select().from(portalMfaSessions).where(eq(portalMfaSessions.sessionId, access.session.id)))[0]) throw new ORPCError("FORBIDDEN");
    role = "admin";
  } else if (access.user.role === "learner" || access.user.role === "trainer") role = access.user.role;
  else throw new ORPCError("FORBIDDEN");
  return next({ context: { origin, db, principal: { id: access.user.id, name: access.user.name, role } } });
});
export const admin = signedIn.use(async ({ context, next }) => {
  if (context.principal.role !== "admin") throw new ORPCError("FORBIDDEN");
  return next();
});
