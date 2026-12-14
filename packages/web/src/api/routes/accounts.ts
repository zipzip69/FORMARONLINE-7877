import { ORPCError } from "@orpc/server";
import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { makePortalAuth, syntheticEmail } from "../auth";
import { adminAudit, suspended, trainerClasses, trainerProfiles } from "../database/backoffice-schema";
import { portalClasses, portalEnrollments, portalMaterials, session, user } from "../database/portal-schema";
import { admin, signedIn } from "../security/portal-access";
import { overrides, permission, permitted, txt } from "../../shared/backoffice";
import { learnerClasses } from "./portal";
import { audit } from "../database/audit";

const userId = z.string().min(1).max(100);
const uuid = z.uuid();
export const accounts = {
  list: admin.handler(async ({context:{db}}) => {
    const [users, profiles, assignments, classes] = await Promise.all([
      db.select({ id:user.id,name:user.name,email:user.email,role:user.role,suspended:suspended.at }).from(user).leftJoin(suspended,eq(user.id,suspended.userId)).where(inArray(user.role,["learner","trainer"])).orderBy(user.name),
      db.select().from(trainerProfiles).orderBy(trainerProfiles.name), db.select().from(trainerClasses), db.select().from(portalClasses).orderBy(portalClasses.name),
    ]);
    return { users:users.filter(item => syntheticEmail.test(item.email)), profiles, assignments, classes };
  }),
  create: admin.input(z.object({ name:txt(120), email:z.email().max(254).regex(syntheticEmail), password:z.string().min(12).max(128), role:z.enum(["trainer","learner"]) })).handler(async ({input,context:{db,origin,principal}}) => {
    const email = input.email.toLowerCase();
    const [existing] = await db.select({id:user.id}).from(user).where(eq(user.email,email));
    if (existing) throw new ORPCError("CONFLICT");
    const provision = makePortalAuth(db,origin,true);
    let created;
    try { created = await provision.api.signUpEmail({ body:{ ...input,email } }); }
    catch { throw new ORPCError("BAD_REQUEST"); }
    if (created.user.role !== input.role) {
      await db.delete(user).where(eq(user.id,created.user.id));
      throw new ORPCError("INTERNAL_SERVER_ERROR");
    }
    await audit(db,principal.id,`conta.criar.${input.role}`,created.user.id);
    return {id:created.user.id};
  }),
  accountState: admin.input(z.object({ id:userId, suspend:z.boolean() })).handler(async ({input,context:{db,principal}}) => {
    const [target] = await db.select().from(user).where(and(eq(user.id,input.id),inArray(user.role,["trainer","learner"])));
    if (!target || !syntheticEmail.test(target.email)) throw new ORPCError("NOT_FOUND");
    await db.batch([input.suspend ? db.insert(suspended).values({userId:input.id,at:Date.now()}).onConflictDoNothing() : db.delete(suspended).where(eq(suspended.userId,input.id)),db.delete(session).where(eq(session.userId,input.id)),audit(db,principal.id,input.suspend ? "conta.suspender" : "conta.reativar",input.id)]);
    return {ok:true};
  }),
  profileSave: admin.input(z.object({ id:uuid.optional(),name:txt(80),grants:z.array(permission).max(2) })).handler(async ({input,context:{db,principal}}) => {
    const id = input.id ?? crypto.randomUUID();
    if (input.id && !(await db.select().from(trainerProfiles).where(eq(trainerProfiles.id,id)))[0]) throw new ORPCError("NOT_FOUND");
    const values = {id,name:input.name,grants:[...new Set(input.grants)]};
    try { await db.batch([db.insert(trainerProfiles).values(values).onConflictDoUpdate({target:trainerProfiles.id,set:values}),audit(db,principal.id,"perfil.guardar",id)]); }
    catch { throw new ORPCError("CONFLICT"); }
    return {id};
  }),
  trainerAssign: admin.input(z.object({ userId,classId:uuid,profileId:uuid,exceptions:overrides })).handler(async ({input,context:{db,principal}}) => {
    const [target] = await db.select().from(user).where(and(eq(user.id,input.userId),eq(user.role,"trainer")));
    if (!target || !syntheticEmail.test(target.email)) throw new ORPCError("NOT_FOUND");
    if (!(await db.select().from(portalClasses).where(eq(portalClasses.id,input.classId)))[0] || !(await db.select().from(trainerProfiles).where(eq(trainerProfiles.id,input.profileId)))[0]) throw new ORPCError("NOT_FOUND");
    await db.batch([db.insert(trainerClasses).values(input).onConflictDoUpdate({target:[trainerClasses.userId,trainerClasses.classId],set:{profileId:input.profileId,exceptions:input.exceptions}}),audit(db,principal.id,"formador.atribuir",`${input.userId}:${input.classId}`)]);
    return {ok:true};
  }),
  trainerRevoke: admin.input(z.object({ userId,classId:uuid })).handler(async ({input,context:{db,principal}}) => {
    await db.batch([db.delete(trainerClasses).where(and(eq(trainerClasses.userId,input.userId),eq(trainerClasses.classId,input.classId))),audit(db,principal.id,"formador.revogar",`${input.userId}:${input.classId}`)]);
    return {ok:true};
  }),
  classEdit: admin.input(z.object({ id:uuid,name:txt(120),description:txt(1200) })).handler(async ({input,context:{db,principal}}) => {
    await db.batch([db.update(portalClasses).set({name:input.name,description:input.description}).where(eq(portalClasses.id,input.id)),audit(db,principal.id,"turma.editar",input.id)]);
    return {ok:true};
  }),
  unenroll: admin.input(z.object({ userId,classId:uuid })).handler(async ({input,context:{db,principal}}) => {
    await db.batch([db.delete(portalEnrollments).where(and(eq(portalEnrollments.classId,input.classId),eq(portalEnrollments.userId,input.userId))),audit(db,principal.id,"matricula.remover",`${input.userId}:${input.classId}`)]);
    return {ok:true};
  }),
  learnerPreview: admin.input(z.object({ id:userId })).handler(async ({input,context:{db}}) => {
    const [target] = await db.select({email:user.email}).from(user).where(and(eq(user.id,input.id),eq(user.role,"learner")));
    if (!target || !syntheticEmail.test(target.email)) throw new ORPCError("NOT_FOUND");
    return learnerClasses(db,input.id);
  }),
  audit: admin.handler(({context:{db}}) => db.select({action:adminAudit.action,target:adminAudit.target,at:adminAudit.at,name:user.name}).from(adminAudit).innerJoin(user,eq(user.id,adminAudit.actor)).orderBy(desc(adminAudit.at)).limit(100)),
};
const trainer = signedIn.use(({context,next}) => {
  if (context.principal.role !== "trainer") throw new ORPCError("FORBIDDEN");
  return next();
});
export const trainerRoutes = {
  overview: trainer.handler(async ({context:{db,principal}}) => {
    const assigned = await db.select({ turma:portalClasses, grants:trainerProfiles.grants, exceptions:trainerClasses.exceptions }).from(trainerClasses)
      .innerJoin(trainerProfiles,eq(trainerProfiles.id,trainerClasses.profileId)).innerJoin(portalClasses,eq(portalClasses.id,trainerClasses.classId)).where(eq(trainerClasses.userId,principal.id));
    return Promise.all(assigned.map(async ({turma,grants,exceptions}) => {
      const roster = permitted("roster",grants,exceptions);
      const learners = roster ? await db.select({ name:user.name }).from(portalEnrollments).innerJoin(user,eq(user.id,portalEnrollments.userId)).where(eq(portalEnrollments.classId,turma.id)) : null;
      const materials = await db.select({id:portalMaterials.id,title:portalMaterials.title,body:portalMaterials.body}).from(portalMaterials).where(eq(portalMaterials.classId,turma.id));
      return {...turma, learners, materials, canAdd:permitted("materials",grants,exceptions)};
    }));
  }),
  materialAdd: trainer.input(z.object({classId:uuid,title:txt(140),body:txt(6000)})).handler(async ({input,context:{db,principal}}) => {
    await db.transaction(async tx => {
      const [grant] = await tx.select({ grants:trainerProfiles.grants, exceptions:trainerClasses.exceptions }).from(trainerClasses).innerJoin(trainerProfiles,eq(trainerProfiles.id,trainerClasses.profileId)).where(and(eq(trainerClasses.userId,principal.id),eq(trainerClasses.classId,input.classId)));
      if (!grant || !permitted("materials",grant.grants,grant.exceptions)) throw new ORPCError("FORBIDDEN");
      await tx.insert(portalMaterials).values({...input,id:crypto.randomUUID()});
      await tx.insert(adminAudit).values({id:crypto.randomUUID(),actor:principal.id,action:"formador.material",target:input.classId,at:Date.now()});
    });
    return {ok:true};
  }),
};
