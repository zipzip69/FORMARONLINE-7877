import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

const instant = (name: string) => integer(name, { mode: "timestamp_ms" });
export const user = sqliteTable("portal_user", {
  id: text().primaryKey(), name: text().notNull(), email: text().notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false), image: text(),
  createdAt: instant("created_at").notNull(), updatedAt: instant("updated_at").notNull(),
  role: text().notNull().default("learner"), twoFactorEnabled: integer("two_factor_enabled", { mode: "boolean" }).default(false),
});
export const session = sqliteTable("portal_session", {
  id: text().primaryKey(), expiresAt: instant("expires_at").notNull(), token: text().notNull().unique(),
  createdAt: instant("created_at").notNull(), updatedAt: instant("updated_at").notNull(), ipAddress: text("ip_address"), userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
});
export const account = sqliteTable("portal_account", {
  id: text().primaryKey(), accountId: text("account_id").notNull(), providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }), accessToken: text("access_token"), refreshToken: text("refresh_token"), idToken: text("id_token"),
  accessTokenExpiresAt: instant("access_token_expires_at"), refreshTokenExpiresAt: instant("refresh_token_expires_at"), scope: text(), password: text(), createdAt: instant("created_at").notNull(), updatedAt: instant("updated_at").notNull(),
});
export const verification = sqliteTable("portal_verification", {
  id: text().primaryKey(), identifier: text().notNull(), value: text().notNull(), expiresAt: instant("expires_at").notNull(), createdAt: instant("created_at").notNull(), updatedAt: instant("updated_at").notNull(),
});
export const twoFactor = sqliteTable("portal_two_factor", {
  id: text().primaryKey(), secret: text().notNull(), backupCodes: text("backup_codes").notNull(),
  userId: text("user_id").notNull().unique().references(() => user.id, { onDelete: "cascade" }), verified: integer({ mode: "boolean" }).default(true),
});
export const portalClasses = sqliteTable("portal_classes", {
  id: text().primaryKey(), name: text().notNull(), description: text().notNull(),
});
export const portalEnrollments = sqliteTable("portal_enrollments", {
  classId: text("class_id").notNull().references(() => portalClasses.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
}, t => [primaryKey({ columns: [t.userId, t.classId] })]);
export const portalMaterials = sqliteTable("portal_materials", {
  id: text().primaryKey(), classId: text("class_id").notNull().references(() => portalClasses.id, { onDelete: "cascade" }), title: text().notNull(), body: text().notNull(),
});

// A second factor belongs to a particular sign-in session, never to all sessions of a user.
export const portalMfaSessions = sqliteTable("portal_mfa_sessions", {
  sessionId: text("session_id").primaryKey().references(() => session.id, { onDelete: "cascade" }),
});
