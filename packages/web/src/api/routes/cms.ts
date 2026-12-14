import { ORPCError } from "@orpc/server";
import { desc, eq, isNotNull, sql } from "drizzle-orm";
import { z } from "zod";
import { base } from "../__core/app";
import { portalEnabled } from "../auth";
import { getDatabase } from "../database/connection";
import { adminAudit, cmsMenu, cmsPages, cmsVersions, courseDrafts } from "../database/backoffice-schema";
import { courses } from "../database/schema";
import { courseFields, document, navigation, pagePath } from "../../shared/backoffice";
import { admin } from "../security/portal-access";
import { audit } from "../database/audit";

export const cms = {
  page: base.input(z.object({ path: pagePath })).handler(async ({input}) => {
    if (!portalEnabled()) return null;
    const [page] = await (await getDatabase()).select({ live: cmsPages.live, archived: cmsPages.archived }).from(cmsPages).where(eq(cmsPages.path,input.path));
    return page?.archived ? { archived: true as const, content:null } : page?.live ? { archived:false as const, content:page.live } : null;
  }),
  menu: base.handler(async () => !portalEnabled() ? null : (await (await getDatabase()).select({ live: cmsMenu.live }).from(cmsMenu).where(eq(cmsMenu.id,"site")))[0]?.live ?? null),
};
export const cmsAdmin = {
  pages: admin.handler(async ({context:{ db }}) => db.select({path:cmsPages.path,revision:cmsPages.revision,archived:cmsPages.archived,live:isNotNull(cmsPages.live)}).from(cmsPages).orderBy(cmsPages.path)),
  pageDraft: admin.input(z.object({path:pagePath})).handler(async ({input,context:{db}}) => (await db.select({draft:cmsPages.draft,revision:cmsPages.revision}).from(cmsPages).where(eq(cmsPages.path,input.path)))[0] ?? null),
  history: admin.input(z.object({ path:pagePath })).handler(({input,context:{db}}) => db.select({ revision:cmsVersions.revision,at:cmsVersions.at }).from(cmsVersions).where(eq(cmsVersions.path,input.path)).orderBy(desc(cmsVersions.revision)).limit(50)),
  pageVersion: admin.input(z.object({path:pagePath,revision:z.number().int().positive()})).handler(async ({input,context:{db}}) => (await db.select({content:cmsVersions.content}).from(cmsVersions).where(sql`${cmsVersions.path} = ${input.path} AND ${cmsVersions.revision} = ${input.revision}`))[0]?.content ?? null),
  pageSave: admin.input(z.object({ path:pagePath, content:document, revision:z.number().int().min(0) })).handler(async ({input,context:{db,principal}}) => {
    const revision = input.revision + 1;
    try {
      await db.transaction(async tx => {
        const [current] = await tx.select().from(cmsPages).where(eq(cmsPages.path,input.path));
        if ((current?.revision ?? 0) !== input.revision) throw new ORPCError("CONFLICT");
        if (current) await tx.update(cmsPages).set({ draft:input.content,revision }).where(eq(cmsPages.path,input.path));
        else await tx.insert(cmsPages).values({ path:input.path,draft:input.content,revision });
        await tx.insert(cmsVersions).values({ path:input.path,revision,at:Date.now(),content:input.content });
        await tx.insert(adminAudit).values({ id:crypto.randomUUID(), actor:principal.id, action:"cms.rascunho", target:input.path, at:Date.now() });
      });
    } catch (e) { if (e instanceof ORPCError) throw e; throw new ORPCError("CONFLICT"); }
    return { revision };
  }),
  pageState: admin.input(z.object({ path:pagePath, revision:z.number().int().positive(), state:z.enum(["publish","unpublish","archive"]) })).handler(async ({input,context:{db,principal}}) => {
    await db.transaction(async tx => {
      const [page] = await tx.select({revision:cmsPages.revision}).from(cmsPages).where(eq(cmsPages.path,input.path));
      if (!page) throw new ORPCError("NOT_FOUND");
      if (page.revision !== input.revision) throw new ORPCError("CONFLICT");
      await tx.update(cmsPages).set({ live:input.state === "publish" ? sql`${cmsPages.draft}` : null, archived:input.state === "archive" }).where(eq(cmsPages.path,input.path));
      await tx.insert(adminAudit).values({ id:crypto.randomUUID(), actor:principal.id, action:`cms.${input.state}`, target:input.path, at:Date.now() });
    });
    return { ok:true };
  }),
  menuGet: admin.handler(async ({context:{db}}) => (await db.select().from(cmsMenu).where(eq(cmsMenu.id,"site")))[0] ?? null),
  menuSave: admin.input(z.object({ content:navigation, publish:z.boolean() })).handler(async ({input,context:{db,principal}}) => {
    const values = { draft:input.content, ...(input.publish ? {live:input.content} : {}) };
    await db.batch([db.insert(cmsMenu).values({id:"site",...values}).onConflictDoUpdate({ target:cmsMenu.id,set:values }),audit(db,principal.id,input.publish ? "menu.publicar" : "menu.rascunho","site")]);
    return { ok:true };
  }),
  courses: admin.handler(async ({context:{db}}) => {
    const [published,drafts]=await Promise.all([db.select().from(courses).orderBy(courses.title),db.select().from(courseDrafts)]);
    const rows=new Map(published.map(c=>[c.slug,{...c,hasDraft:false}]));
    for (const {slug,content} of drafts) {const old=rows.get(slug);rows.set(slug,{...content,status:old?.status ?? "draft",approvedAt:old?.approvedAt ?? null,editorialNote:old?.editorialNote ?? null,hasDraft:true});}
    return [...rows.values()].sort((a,b)=>a.title.localeCompare(b.title,"pt-PT"));
  }),
  courseSave: admin.input(courseFields.extend({ status:z.enum(["draft","published","archived"]) })).handler(async ({input,context:{db,principal}}) => {
    const {status,...content}=input;
    if (status==="draft") {
      const values={slug:content.slug,content};
      await db.batch([db.insert(courseDrafts).values(values).onConflictDoUpdate({target:courseDrafts.slug,set:{content}}),audit(db,principal.id,"formacao.draft",content.slug)]);
    } else {
      const values = {...content,status,approvedAt:status === "published" ? Date.now() : null};
      await db.batch([db.insert(courses).values(values).onConflictDoUpdate({ target:courses.slug,set:values }),db.delete(courseDrafts).where(eq(courseDrafts.slug,content.slug)),audit(db,principal.id,`formacao.${status}`,content.slug)]);
    }
    return {ok:true};
  }),
};
