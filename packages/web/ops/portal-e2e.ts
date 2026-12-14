import { eq, inArray } from "drizzle-orm";
import { configuredDatabase, makeDatabase, verifyDatabase } from "../src/api/database/connection";
import { makePortalAuth, portalOrigins } from "../src/api/auth";
import { cmsMenu, cmsPages, courseDrafts, trainerProfiles } from "../src/api/database/backoffice-schema";
import { courses } from "../src/api/database/schema";
import { session, user, portalClasses, verification } from "../src/api/database/portal-schema";

if (process.env.FORMAR_INSTITUTION_TEST_ACTIVE !== "1" || process.env.FORMAR_PREVIEW_TURSO !== "1" || process.env.FORMAR_REMOTE_READY === "1") throw new Error("Ensaio requer exclusivamente o Turso institucional de testes");
const origin = portalOrigins().find(o => o.startsWith("https://"));
if (!origin) throw new Error("Origem HTTPS de pré-visualização em falta");
const recovery = Bun.argv[2] === "--cleanup";
if ((!recovery && Bun.argv[2] !== "--run") || (recovery && !/^[a-f0-9-]{36}$/.test(Bun.argv[3] ?? ""))) throw new Error("Indique --run ou --cleanup UUID");
const run = recovery ? Bun.argv[3]! : crypto.randomUUID();
const db = makeDatabase(configuredDatabase(true));
const emails = ["admin", "a", "b", "trainer", "new-learner"].map(role => `e2e-${run}-${role}@formaronline.test`);
const classes = ["A", "B"].map(label => `Ensaio ${run} · Turma ${label}`);
const path = `/paginas/e2e-${run}`;
const profileName = `Perfil ${run}`;
const courseSlug = `e2e-${run}`;
const auth = makePortalAuth(db, origin, true);
const tables = ["portal_user", "portal_account", "portal_session", "portal_two_factor", "portal_verification", "portal_mfa_sessions", "portal_classes", "portal_enrollments", "portal_materials", "courses", "content_pages", "contact_requests", "cms_pages", "cms_versions", "cms_menu", "cms_course_drafts", "portal_suspended", "portal_trainer_profiles", "portal_trainer_classes", "admin_audit"];
async function counts() {
  const results = await db.$client.batch(tables.map(t => `SELECT count(*) AS n FROM ${t}`), "read");
  return Object.fromEntries(tables.map((t, i) => [t, Number(results[i].rows[0].n)]));
}
async function cleanup() {
  const users = await db.select({ id: user.id }).from(user).where(inArray(user.email, emails));
  const turmas = await db.select({ id: portalClasses.id }).from(portalClasses).where(inArray(portalClasses.name, classes));
  await db.transaction(async tx => {
    if (users.length) await tx.delete(verification).where(inArray(verification.value, users.map(u => u.id)));
    if (turmas.length) await tx.delete(portalClasses).where(inArray(portalClasses.id, turmas.map(t => t.id)));
    if (users.length) await tx.delete(user).where(inArray(user.id, users.map(u => u.id)));
    await tx.delete(trainerProfiles).where(eq(trainerProfiles.name,profileName));
    const [menu] = await tx.select().from(cmsMenu).where(eq(cmsMenu.id,"site"));
    if (menu?.draft.header.length===1 && menu.draft.header[0]?.path===path && (!menu.live || (menu.live.header.length===1 && menu.live.header[0]?.path===path))) await tx.delete(cmsMenu).where(eq(cmsMenu.id,"site"));
    await tx.delete(cmsPages).where(eq(cmsPages.path,path));
    await tx.delete(courses).where(eq(courses.slug,courseSlug));
    await tx.delete(courseDrafts).where(eq(courseDrafts.slug,courseSlug));
  });
  console.log(`Limpeza delimitada: ${users.length} contas e ${turmas.length} turmas, incluindo dependências.`);
}
function joinCookies(headers: Headers) {
  return headers.getSetCookie().map(c => c.split(";")[0]).join("; ");
}
try {
  await verifyDatabase(db, "turso-preview");
  if (recovery) { await cleanup(); console.log("Totais após a limpeza:", JSON.stringify(await counts())); }
  else {
    const before = await counts();
    console.log("Ensaio:", run, "Totais iniciais:", JSON.stringify(before));
    try {
      const fixtures = [];
      for (const [i, email] of emails.slice(0,3).entries()) {
        const password = `Test-${crypto.randomUUID()}!`;
        const result = await auth.api.signUpEmail({ body: { email, password, name: ["Administração fictícia", "Formando fictício A", "Formando fictício B"][i] }, returnHeaders: true });
        fixtures.push({ email, password, id: result.response.user.id });
      }
      const admin = fixtures[0];
      const old = await auth.api.signInEmail({ body: { email: admin.email, password: admin.password }, returnHeaders: true });
      const enrollment = await auth.api.signInEmail({ body: { email: admin.email, password: admin.password }, returnHeaders: true });
      const headers = new Headers({ cookie: joinCookies(enrollment.headers) });
      const enable = await auth.api.enableTwoFactor({ body: { password: admin.password }, headers });
      const base32 = new URL(enable.totpURI).searchParams.get("secret");
      if (!base32) throw new Error("Inscrição TOTP sem segredo de teste");
      // Verify the initial code via the same authenticator algorithm used by the library.
      const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
      const bits = [...base32.toUpperCase().replace(/=+$/, "")].map(c => alphabet.indexOf(c).toString(2).padStart(5, "0")).join("");
      const secret = new TextDecoder().decode(Uint8Array.from((bits.match(/.{8}/g) ?? []).map(s => parseInt(s, 2))));
      const code = await auth.api.generateTOTP({ body: { secret } });
      await auth.api.verifyTOTP({ body: { code: code.code }, headers });
      await db.update(user).set({ role: "admin" }).where(eq(user.id, admin.id));
      const oldSession = joinCookies(old.headers);
      const oldCheck = await fetch(`${origin}/api/rpc/portal/adminOverview`, { method: "POST", headers: { Origin: origin, "Sec-Fetch-Site": "same-origin", Cookie: oldSession, "Content-Type": "application/json" }, body: "{}" });
      if (oldCheck.status !== 403 || (await oldCheck.json() as { json?: { code?: string } }).json?.code !== "FORBIDDEN") throw new Error(`Sessão anterior à promoção: esperava 403, recebeu ${oldCheck.status}`);
      console.log("Sessão anterior à ativação de MFA e à promoção: 403.");
      await db.delete(session).where(eq(session.userId, admin.id));
      const browser = Bun.spawn(["python3", new URL("./portal-e2e.py", import.meta.url).pathname], {
        env: { PATH: process.env.PATH!, HOME: process.env.HOME! },
        stdin: new Blob([JSON.stringify({ origin, fixtures, base32, classes, path, profileName, courseSlug, canTestMenu: before.cms_menu===0, trainer:{email:emails[3],password:`Test-${crypto.randomUUID()}!`}, newLearner:{email:emails[4],password:`Test-${crypto.randomUUID()}!`} })]), stdout: "inherit", stderr: "inherit",
      });
      if (await browser.exited) throw new Error("O ensaio de browser não passou");
      const afterTest = await counts();
      console.log("Totais depois dos fluxos, antes da limpeza:", JSON.stringify(afterTest));
      for (const [table, increment] of Object.entries({ portal_user: 5, portal_account: 5, portal_two_factor: 1, portal_classes: 2, portal_enrollments: 2, portal_materials: 3, cms_pages: 1, cms_versions: 2, portal_suspended: 1, portal_trainer_profiles: 1, portal_trainer_classes: 1 })) {
        if (afterTest[table] !== before[table] + increment) throw new Error(`Persistência inesperada: ${table}`);
      }
    } finally {
      await cleanup();
      const after = await counts();
      console.log("Totais finais:", JSON.stringify(after));
      if (JSON.stringify(after) !== JSON.stringify(before)) {
        console.error("Totais finais diferentes da linha de base; investigar antes de operação.");
        process.exitCode = 1;
      }
    }
  }
} catch (e) {
  // Never echo a SQL error, cookie, connection string or provider headers.
  const status = e && typeof e === "object" && "statusCode" in e ? ` HTTP ${String(e.statusCode)}` : "";
  const code = e && typeof e === "object" && "body" in e && e.body && typeof e.body === "object" && "code" in e.body ? ` ${String(e.body.code)}` : "";
  console.error(`Ensaio interrompido.${status}${code} ${e instanceof Error && /^(Sessão anterior|O ensaio|Persistência inesperada|Totais finais|Inscrição TOTP)/.test(e.message) ? e.message : ""}`);
  process.exitCode = 1;
} finally { db.$client.close(); }
