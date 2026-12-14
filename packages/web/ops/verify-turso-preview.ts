import assert from "node:assert/strict";
import { configuredDatabase, makeDatabase, verifyDatabase } from "../src/api/database/connection";
import { syntheticEmail, syntheticMessage, syntheticName, syntheticPrivacyVersion } from "../src/shared/public";

const id = Bun.argv[2];
const mode = Bun.argv[3];
if (!id?.match(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/) || !["--full", "--retained"].includes(mode ?? "")) throw new Error("Indique o UUID do ensaio e --full ou --retained");
const db = makeDatabase(configuredDatabase(true));
const client = db.$client;
const base = "http://localhost:4200";
const key = `ensaio-${crypto.randomUUID()}`;
const slugs = [`${key}-rascunho`, `${key}-publicado`];
const note = `sintético: ${key}`;
const fields = [slugs[0], "Ensaio sintético — não é uma oferta", "Dados de verificação temporários", "Ficha sintética sem inscrição.", "Teste", note];
const rpc = (path: string, json?: object, site = "same-origin") => fetch(`${base}/api/rpc/${path}`, { method: "POST", headers: { "Content-Type": "application/json", "Sec-Fetch-Site": site }, body: JSON.stringify({ json }) });
try {
  await verifyDatabase(db, "turso-preview");
  const payload = { id, name: syntheticName, email: syntheticEmail(id), subject: "Formações", message: syntheticMessage, acknowledged: true };
  const read = () => client.execute({ sql: "SELECT email, name, phone, subject, message, privacy_version FROM contact_requests WHERE id=?", args: [id] });
  const record = await read();
  assert.equal(record.rows.length, 1);
  for (const [k, v] of Object.entries({ email: payload.email, name: payload.name, phone: null, subject: payload.subject, message: payload.message, privacy_version: syntheticPrivacyVersion })) assert.equal(record.rows[0]?.[k], v);
  console.log("Recibo do browser confirmado por ligação independente a Turso.");
  if (mode === "--full") {
    const denied = await rpc("contact/submit", { ...payload, name: "Entrada não permitida (sintética)" });
    assert.equal(denied.status, 400);
    assert.equal((await rpc("contact/submit", payload, "cross-site")).status, 403);
    const replay = await rpc("contact/submit", payload);
    assert.equal(replay.status, 200);
    assert.equal((await replay.json() as { json: { reference: string } }).json.reference, `FO-${id.toUpperCase()}`);
    assert.equal((await read()).rows.length, 1);
    assert.equal((await rpc("contact/list")).status, 404);
    await client.execute({ sql: "INSERT INTO courses (slug,title,summary,description,category,editorial_note) VALUES (?,?,?,?,?,?)", args: fields });
    await assert.rejects(client.execute({ sql: "INSERT INTO courses (slug,title,summary,description,category,editorial_note,status) VALUES (?,?,?,?,?,?,'published')", args: [`${key}-invalido`, ...fields.slice(1)] }), /constraint/i);
    await client.execute({ sql: "INSERT INTO courses (slug,title,summary,description,category,editorial_note,status,approved_at) VALUES (?,?,?,?,?,?,'published',?)", args: [slugs[1], ...fields.slice(1), Date.now()] });
    const list = await rpc("catalog/list");
    assert.equal(list.status, 200);
    assert.equal(list.headers.get("cache-control"), "no-store");
    const body = await list.json() as { json: { slug: string; editorialNote?: string }[] };
    const visible = body.json.filter(c => slugs.includes(c.slug));
    assert.equal(visible.length, 1);
    assert.equal(visible[0]?.slug, slugs[1]);
    assert.ok(!("editorialNote" in visible[0]!));
    assert.equal((await rpc("catalog/detail", { slug: slugs[0] })).status, 404);
    const detail = await rpc("catalog/detail", { slug: slugs[1] });
    assert.equal(detail.status, 200);
    const detailText = await detail.text();
    assert.ok(detailText.includes("Ficha sintética sem inscrição"));
    assert.ok(!detailText.includes(note));
    console.log("Entrada não padronizada 400; outra origem 403; repetição idempotente; leitura de pedidos 404; restrição editorial, lista e detalhe confirmados.");
  }
} finally {
  try {
    if (mode === "--full") {
      const gone = await client.execute({ sql: "DELETE FROM courses WHERE slug IN (?,?,?) AND editorial_note=?", args: [...slugs, `${key}-invalido`, note] });
      assert.equal((await client.execute({ sql: "SELECT slug FROM courses WHERE slug IN (?,?,?) AND editorial_note=?", args: [...slugs, `${key}-invalido`, note] })).rows.length, 0);
      console.log(`Ações sintéticas removidas: ${gone.rowsAffected}. Restantes deste ensaio: 0.`);
    }
  } finally { client.close(); }
}
