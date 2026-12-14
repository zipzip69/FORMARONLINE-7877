import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { fileURLToPath } from "node:url";
import * as schema from "./schema";

export const previewFile = () => `file:${fileURLToPath(new URL("../../../formar-preview.db", import.meta.url))}`;
export const testMarker = "formaronline-synthetic-only-v1";
export type DatabaseMode = "local-preview" | "turso-preview" | "production";
export function databaseMode(dev: boolean, env = process.env): DatabaseMode {
  if (!dev) return "production";
  const local = env.FORMAR_PREVIEW_LOCAL === "1";
  const remote = env.FORMAR_PREVIEW_TURSO === "1";
  if (local === remote) throw new Error("Selecione exatamente uma base de pré-visualização");
  return local ? "local-preview" : "turso-preview";
}
function tursoHost(value?: string) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (["https:", "libsql:"].includes(url.protocol) && !url.username && !url.password && !url.port && !url.search && !url.hash && ["", "/"].includes(url.pathname) && url.hostname.endsWith(".turso.io")) return url.hostname;
  } catch { /* report only the configuration class, never the value */ }
}
export function configuredDatabase(dev: boolean, env = process.env) {
  const mode = databaseMode(dev, env);
  if (mode === "local-preview") return { url: previewFile() };
  if (mode === "turso-preview") {
    if (env.FORMAR_INSTITUTION_TEST_ACTIVE === "1") {
      const url = env.FORMAR_INSTITUTION_TEST_TURSO_URL;
      const host = tursoHost(url);
      if (env.FORMAR_REMOTE_READY === "1" || !host || host === tursoHost(env.DATABASE_URL) || host === tursoHost(env.TURSO_DATABASE_URL) || !env.FORMAR_INSTITUTION_TEST_TURSO_TOKEN?.trim()) throw new Error("Destino institucional de teste inválido");
      return { url: url!, authToken: env.FORMAR_INSTITUTION_TEST_TURSO_TOKEN };
    }
    const host = tursoHost(env.DATABASE_URL);
    if (env.FORMAR_REMOTE_READY === "1" || !host || host !== env.FORMAR_PREVIEW_TURSO_HOST || !env.DATABASE_AUTH_TOKEN?.trim()) throw new Error("Destino Turso de teste não confirmado");
    return { url: env.DATABASE_URL!, authToken: env.DATABASE_AUTH_TOKEN };
  }
  if (env.FORMAR_REMOTE_READY !== "1") throw new Error("Base Turso de produção não ativada");
  const host = tursoHost(env.TURSO_DATABASE_URL);
  if (!host || host === tursoHost(env.DATABASE_URL) || host === env.FORMAR_PREVIEW_TURSO_HOST || host === tursoHost(env.FORMAR_INSTITUTION_TEST_TURSO_URL) || !env.TURSO_AUTH_TOKEN?.trim()) throw new Error("Instância Turso institucional distinta não configurada");
  return { url: env.TURSO_DATABASE_URL!, authToken: env.TURSO_AUTH_TOKEN };
}

export const makeDatabase = (config: Parameters<typeof createClient>[0]) => drizzle(createClient(config), { schema });
type Database = ReturnType<typeof makeDatabase>;
export async function hasTestMarker(db: Database) {
  const { rows } = await db.$client.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='formar_preview_identity'");
  if (!rows.length) return false;
  const { rows: identities } = await db.$client.execute("SELECT purpose FROM formar_preview_identity");
  if (identities.length !== 1 || identities[0]?.purpose !== testMarker) throw new Error("Identidade da base não reconhecida");
  return true;
}
export async function verifyDatabase(db: Database, mode: DatabaseMode) {
  if (mode === "local-preview") return;
  if (await hasTestMarker(db) !== (mode === "turso-preview")) throw new Error("Identidade Turso incompatível com o modo");
}
let instance: Promise<Database> | undefined;
const dev = import.meta.env?.DEV === true;
export const isPreview = () => dev;
export const isTursoPreview = () => dev && process.env.FORMAR_PREVIEW_TURSO === "1";
export function getDatabase() {
  return instance ??= (async () => {
    const db = makeDatabase(configuredDatabase(dev));
    try { await verifyDatabase(db, databaseMode(dev)); return db; }
    catch (error) { db.$client.close(); throw error; }
  })().catch(error => { instance = undefined; throw error; });
}
