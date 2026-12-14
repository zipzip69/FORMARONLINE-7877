import { configuredDatabase, makeDatabase, previewFile, verifyDatabase } from "../src/api/database/connection";
import { syntheticMessage, syntheticName, syntheticPrivacyVersion } from "../src/shared/public";

const [target, action] = Bun.argv.slice(2);
if (!["--test-remote", "--legacy-local"].includes(target ?? "") || !["--inspect", "--apply"].includes(action ?? "")) throw new Error("Indique --test-remote ou --legacy-local, seguido de --inspect ou --apply");
const remote = target === "--test-remote";
const db = makeDatabase(remote ? configuredDatabase(true) : { url: previewFile() });
const client = db.$client;
const where = remote
  ? "privacy_version = ? AND name = ? AND message = ? AND phone IS NULL AND email = 'teste-' || id || '@example.test'"
  : "privacy_version = ? AND name = ? AND message = ? AND phone IS NULL AND email LIKE 'e2e-%@example.test'";
const args = remote ? [syntheticPrivacyVersion, syntheticName, syntheticMessage] : ["contactos-v1", syntheticName, "Teste sintético de persistência local do formulário."];
const counts = async () => (await client.execute({ sql: `SELECT count(*) AS total, count(CASE WHEN ${where} THEN 1 END) AS scoped FROM contact_requests`, args })).rows[0];
try {
  if (remote) await verifyDatabase(db, "turso-preview");
  const before = await counts();
  const removed = action === "--apply" ? (await client.execute({ sql: `DELETE FROM contact_requests WHERE ${where}`, args })).rowsAffected : 0;
  const after = await counts();
  console.log({ target, before, removed, after });
} finally { client.close(); }
