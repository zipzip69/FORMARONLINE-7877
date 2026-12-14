import { migrate } from "drizzle-orm/libsql/migrator";
import { configuredDatabase, hasTestMarker, makeDatabase, previewFile, testMarker, verifyDatabase } from "../src/api/database/connection";

const target = Bun.argv[2];
if (target !== "--local" && target !== "--test-remote" && target !== "--remote") throw new Error("Indique --local, --test-remote ou --remote");
if (target === "--local" && process.env.FORMAR_PREVIEW_LOCAL !== "1") throw new Error("Pré-visualização local não ativada");
if (target === "--test-remote" && process.env.FORMAR_PREVIEW_TURSO !== "1") throw new Error("Pré-visualização Turso não ativada");
const db = makeDatabase(target === "--local" ? { url: previewFile() } : configuredDatabase(target === "--test-remote"));
try {
  if (target === "--test-remote" && !await hasTestMarker(db)) {
    const { rows } = await db.$client.execute("SELECT name FROM sqlite_master WHERE name NOT LIKE 'sqlite_%'");
    if (rows.length) throw new Error("A base de teste inicial tem de estar vazia");
    await db.$client.batch([
      "CREATE TABLE formar_preview_identity (purpose TEXT PRIMARY KEY NOT NULL)",
      { sql: "INSERT INTO formar_preview_identity VALUES (?)", args: [testMarker] },
    ], "write");
  }
  if (target !== "--local") await verifyDatabase(db, target === "--remote" ? "production" : "turso-preview");
  await migrate(db, { migrationsFolder: new URL("../drizzle", import.meta.url).pathname });
  console.info(`Migrações aplicadas (${target})`);
} finally { db.$client.close(); }
