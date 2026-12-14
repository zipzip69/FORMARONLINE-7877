import { afterAll, expect, test } from "bun:test";
import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { migrate } from "drizzle-orm/libsql/migrator";
import { sql } from "drizzle-orm";
import { createApp } from "../src/api/__core/app";
import { configuredDatabase, makeDatabase } from "../src/api/database/connection";
import { courses } from "../src/api/database/schema";
import { catalogRoutes } from "../src/api/routes/catalog";
import { contactRoutes } from "../src/api/routes/contact";
import { publicHttp } from "../src/api/security/http";
import { may, type Principal } from "../src/api/security/policy";
import type { RouterClient } from "@orpc/server";

const db = makeDatabase({ url: ":memory:" });
await migrate(db, { migrationsFolder: new URL("../drizzle", import.meta.url).pathname });
const router = { catalog: catalogRoutes(() => db), contact: contactRoutes(() => db, () => true) };
const app = publicHttp(createApp(router), () => true);
const api: RouterClient<typeof router> = createORPCClient(new RPCLink({
  url: "http://local.test/api/rpc", headers: { "sec-fetch-site": "same-origin" },
  fetch: request => Promise.resolve(app.fetch(request)),
}));
afterAll(() => db.$client.close());
const example = { title: "Formação fictícia", summary: "Ficha sintética", description: "Descrição sintética", category: "Teste", editorialNote: "Nota privada" };

test("publicação exige aprovação e só expõe campos autorizados", async () => {
  await db.insert(courses).values([{ slug: "rascunho", ...example }, { slug: "arquivada", ...example, status: "archived" }, { slug: "exemplo", ...example, status: "published", approvedAt: 1, modality: "Online", durationHours: 8 }]);
  await expect(db.insert(courses).values({ ...example, slug: "sem-aprovacao", status: "published" }).run()).rejects.toThrow();
  const rows = await api.catalog.list();
  expect(rows.map(row => row.slug)).toEqual(["exemplo"]);
  expect(rows[0]).not.toHaveProperty("editorialNote");
  expect(await api.catalog.detail({ slug: "exemplo" })).toMatchObject({ description: "Descrição sintética", durationHours: 8 });
  for (const slug of ["rascunho", "arquivada", "inexistente"]) await expect(api.catalog.detail({ slug })).rejects.toMatchObject({ code: "NOT_FOUND" });
});

const input = { id: crypto.randomUUID(), name: "Pessoa fictícia", email: "unit@example.test", message: "Um teste sintético de formulário.", subject: "Consultoria" as const, acknowledged: true as const };
test("valida, guarda e repete envio sem duplicar; limita por email", async () => {
  await expect(api.contact.submit({ ...input, email: "inválido" })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  await expect(api.contact.submit({ ...input, message: "curta" })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  const first = await api.contact.submit(input);
  expect(first).toEqual({ reference: `FO-${input.id.toUpperCase()}` });
  expect(await api.contact.submit(input)).toEqual(first);
  const [record] = (await db.run(sql`SELECT name, status, privacy_version FROM contact_requests WHERE id = ${input.id}`)).rows;
  expect(record?.name).toBe(input.name);
  expect(record?.status).toBe("new");
  expect(record?.privacy_version).toBe("contactos-v1");
  await expect(api.contact.submit({ ...input, message: "Mensagem diferente com o mesmo ID." })).rejects.toMatchObject({ code: "TOO_MANY_REQUESTS" });
  for (let i = 0; i < 3; i++) await api.contact.submit({ ...input, id: crypto.randomUUID() });
  await expect(api.contact.submit({ ...input, id: crypto.randomUUID() })).rejects.toMatchObject({ code: "TOO_MANY_REQUESTS" });
});

test("nega origem não permitida, limita tamanho e não expõe pedidos por leitura", async () => {
  const url = "/api/rpc/contact/submit";
  const body = JSON.stringify({ json: input });
  const foreign = await app.request(url, { method: "POST", body, headers: { "sec-fetch-site": "cross-site", origin: "https://outro.example.test" } });
  expect(foreign.status).toBe(403);
  const large = await app.request(url, { method: "POST", body: "x".repeat(30_000), headers: { "sec-fetch-site": "same-origin" } });
  expect(large.status).toBe(413);
  expect((await app.request("/api/rpc/contact/list", { method: "POST", body: "{}" })).status).toBe(404);
});

test("produção não assume a base local nem as credenciais do scaffold", () => {
  expect(() => configuredDatabase(false, { FORMAR_PREVIEW_LOCAL: "1" })).toThrow();
  expect(() => configuredDatabase(false, { FORMAR_REMOTE_READY: "1", DATABASE_URL: "file:preview.db", DATABASE_AUTH_TOKEN: "synthetic" })).toThrow();
  expect(configuredDatabase(true, { FORMAR_PREVIEW_LOCAL: "1" }).url).toStartWith("file:");
});

test("permissões isolam turmas e exigem MFA para funções sensíveis", () => {
  const trainer: Principal = { userId: "t1", mfaVerified: true, staffRoles: [], classAssignments: [{ classId: "A", role: "trainer" }] };
  expect(may(null, "class:learn", "A")).toBe(false);
  expect(may(trainer, "class:teach", "A")).toBe(true);
  expect(may(trainer, "class:teach", "B")).toBe(false);
  expect(may(trainer, "class:learn", "A")).toBe(false);
  expect(may({ ...trainer, mfaVerified: false }, "class:teach", "A")).toBe(false);
  expect(may({ ...trainer, staffRoles: ["editor"] }, "intake:review")).toBe(false);
});

test("modo Turso de testes requer escolha e destino fixados; produção requer credenciais próprias", () => {
  const env = { FORMAR_PREVIEW_TURSO: "1", FORMAR_PREVIEW_TURSO_HOST: "teste.turso.io", DATABASE_URL: "libsql://teste.turso.io", DATABASE_AUTH_TOKEN: "ficticio" };
  expect(configuredDatabase(true, env).url).toBe(env.DATABASE_URL);
  expect(() => configuredDatabase(true, { ...env, FORMAR_PREVIEW_LOCAL: "1" })).toThrow();
  expect(() => configuredDatabase(true, { ...env, FORMAR_PREVIEW_TURSO_HOST: "outra.turso.io" })).toThrow();
  expect(() => configuredDatabase(false, { ...env, FORMAR_REMOTE_READY: "1" })).toThrow();
  expect(() => configuredDatabase(false, { ...env, FORMAR_REMOTE_READY: "1", TURSO_DATABASE_URL: env.DATABASE_URL, TURSO_AUTH_TOKEN: "ficticio" })).toThrow();
});
