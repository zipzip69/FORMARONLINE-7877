import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { CmsDocument, CmsNavigation, courseFields, overrides } from "../../shared/backoffice";
import type { z } from "zod";
import { portalClasses, user } from "./portal-schema";

export const cmsPages = sqliteTable("cms_pages", {
  path: text().primaryKey(), draft: text({ mode: "json" }).$type<CmsDocument>().notNull(), live: text({ mode: "json" }).$type<CmsDocument>(), archived: integer({ mode: "boolean" }).notNull().default(false), revision: integer().notNull(),
});
export const cmsVersions = sqliteTable("cms_versions", {
  path: text().notNull().references(() => cmsPages.path, { onDelete: "cascade" }), revision: integer().notNull(), at: integer().notNull(), content: text({ mode: "json" }).$type<CmsDocument>().notNull(),
}, t => [primaryKey({ columns: [t.path, t.revision] })]);
export const cmsMenu = sqliteTable("cms_menu", { id: text().primaryKey(), draft: text({mode:"json"}).$type<CmsNavigation>().notNull(), live: text({mode:"json"}).$type<CmsNavigation>() });
export const suspended = sqliteTable("portal_suspended", { userId: text("user_id").primaryKey().references(() => user.id, { onDelete: "cascade" }), at: integer().notNull() });
export const trainerProfiles = sqliteTable("portal_trainer_profiles", { id: text().primaryKey(), name: text().notNull().unique(), grants: text({ mode: "json" }).$type<string[]>().notNull() });
export const trainerClasses = sqliteTable("portal_trainer_classes", {
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }), classId: text("class_id").notNull().references(() => portalClasses.id, { onDelete: "cascade" }), profileId: text("profile_id").notNull().references(() => trainerProfiles.id), exceptions: text({mode:"json"}).$type<z.infer<typeof overrides>>().notNull(),
}, t => [primaryKey({ columns: [t.userId, t.classId] })]);
export const adminAudit = sqliteTable("admin_audit", { id: text().primaryKey(), actor: text().notNull().references(() => user.id, { onDelete: "cascade" }), action: text().notNull(), target: text().notNull(), at: integer().notNull() });

export const courseDrafts = sqliteTable("cms_course_drafts", { slug: text().primaryKey(), content: text({mode:"json"}).$type<z.infer<typeof courseFields>>().notNull() });
