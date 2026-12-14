import { ORPCError } from "@orpc/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { admin, signedIn } from "../security/portal-access";
import { audit } from "../database/audit";
import { syntheticEmail } from "../auth";
import { getDatabase } from "../database/connection";
import { adminAudit } from "../database/backoffice-schema";
import { portalClasses, portalEnrollments, portalMaterials, user } from "../database/portal-schema";

const learner = signedIn.use(async ({ context, next }) => {
  if (context.principal.role !== "learner") throw new ORPCError("FORBIDDEN");
  return next();
});
const id = z.uuid();
const text = (max: number) => z.string().trim().min(1).max(max);
async function requireClass(db: Awaited<ReturnType<typeof getDatabase>>, classId: string) {
  if (!(await db.select({ id: portalClasses.id }).from(portalClasses).where(eq(portalClasses.id, classId)))[0]) throw new ORPCError("NOT_FOUND");
}

export async function learnerClasses(db: Awaited<ReturnType<typeof getDatabase>>, learnerId: string) {
    const rows = await db.select({ turma: portalClasses, material: { id: portalMaterials.id, title: portalMaterials.title, body: portalMaterials.body } })
      .from(portalEnrollments).innerJoin(portalClasses, eq(portalClasses.id, portalEnrollments.classId))
      .leftJoin(portalMaterials, eq(portalMaterials.classId, portalClasses.id)).where(eq(portalEnrollments.userId, learnerId))
      .orderBy(portalClasses.name, portalMaterials.title);
    const classes = new Map<string, (typeof rows)[number]["turma"] & { materials: Array<NonNullable<(typeof rows)[number]["material"]>> }>();
    for (const { turma, material } of rows) {
      if (!classes.has(turma.id)) classes.set(turma.id, { ...turma, materials: [] });
      if (material) classes.get(turma.id)?.materials.push(material);
    }
    return { classes: [...classes.values()] };
}

export const portal = {
  me: signedIn.handler(({ context }) => ({ name: context.principal.name, role: context.principal.role })),
  adminOverview: admin.handler(async ({ context: { db } }) => {
    const [classes, learners, enrollments, materials] = await Promise.all([
      db.select().from(portalClasses).orderBy(portalClasses.name),
      db.select({ id: user.id, name: user.name, email: user.email }).from(user).where(eq(user.role, "learner")).orderBy(user.name),
      db.select().from(portalEnrollments), db.select().from(portalMaterials),
    ]);
    return { classes, learners: learners.filter(item => syntheticEmail.test(item.email)), enrollments, materials };
  }),
  createClass: admin.input(z.object({ name: text(120), description: text(1200) })).handler(async ({ input, context: { db, principal } }) => {
    const classId = crypto.randomUUID();
    await db.batch([db.insert(portalClasses).values({ id: classId, name: input.name, description: input.description }), audit(db, principal.id, "turma.criar", classId)]);
    return { id: classId };
  }),
  enroll: admin.input(z.object({ classId: id, userId: z.string().min(1).max(100) })).handler(async ({ input, context: { db, principal } }) => {
    await requireClass(db, input.classId);
    const [candidate] = await db.select({ email: user.email }).from(user).where(and(eq(user.id, input.userId), eq(user.role, "learner")));
    if (!candidate || !syntheticEmail.test(candidate.email)) throw new ORPCError("NOT_FOUND");
    await db.batch([db.insert(portalEnrollments).values({ classId: input.classId, userId: input.userId }).onConflictDoNothing(), audit(db,principal.id,"matricula.adicionar",`${input.userId}:${input.classId}`)]);
    return { ok: true };
  }),
  addMaterial: admin.input(z.object({ classId: id, title: text(140), body: text(6000) })).handler(async ({ input, context: { db, principal } }) => {
    await requireClass(db, input.classId);
    const id = crypto.randomUUID();
    await db.batch([db.insert(portalMaterials).values({ id, classId: input.classId, title: input.title, body: input.body }),audit(db,principal.id,"material.adicionar",input.classId)]);
    return { id };
  }),
  editMaterial: admin.input(z.object({ id, title:text(140), body:text(6000) })).handler(async ({input,context:{db,principal}}) => {
    await db.transaction(async tx => {
      const [updated] = await tx.update(portalMaterials).set({title:input.title,body:input.body}).where(eq(portalMaterials.id,input.id)).returning({id:portalMaterials.id});
      if (!updated) throw new ORPCError("NOT_FOUND");
      await tx.insert(adminAudit).values({id:crypto.randomUUID(), actor:principal.id,action:"material.editar",target:input.id,at:Date.now()});
    });
    return {ok:true};
  }),
  removeMaterial: admin.input(z.object({ id })).handler(async ({input,context:{db,principal}}) => {
    await db.transaction(async tx => {
      const [removed] = await tx.delete(portalMaterials).where(eq(portalMaterials.id,input.id)).returning({id:portalMaterials.id});
      if (!removed) throw new ORPCError("NOT_FOUND");
      await tx.insert(adminAudit).values({id:crypto.randomUUID(), actor:principal.id,action:"material.remover",target:input.id,at:Date.now()});
    });
    return {ok:true};
  }),
  learnerOverview: learner.handler(async ({ context: { db, principal } }) => {
    return learnerClasses(db, principal.id);
  }),
};
