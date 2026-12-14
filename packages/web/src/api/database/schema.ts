import { check, index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const courses = sqliteTable("courses", {
  slug: text().primaryKey().notNull(),
  title: text().notNull(),
  summary: text().notNull(),
  description: text().notNull(),
  category: text().notNull(),
  modality: text(),
  durationHours: integer("duration_hours"),
  location: text(),
  availability: text({ enum: ["open", "closed"] }),
  status: text({ enum: ["draft", "published", "archived"] }).notNull().default("draft"),
  approvedAt: integer("approved_at"),
  editorialNote: text("editorial_note"),
}, t => [index("courses_status_idx").on(t.status), check("courses_publication_requires_approval", sql`${t.status} <> 'published' OR ${t.approvedAt} IS NOT NULL`)]);

export const contactRequests = sqliteTable("contact_requests", {
  id: text().primaryKey().notNull(),
  name: text().notNull(),
  email: text().notNull(),
  phone: text(),
  subject: text().notNull(),
  message: text().notNull(),
  status: text({ enum: ["new", "reviewed", "closed"] }).notNull().default("new"),
  privacyVersion: text("privacy_version").notNull(),
  createdAt: integer("created_at").notNull(),
}, t => [index("contact_requests_created_idx").on(t.createdAt), index("contact_requests_email_created_idx").on(t.email, t.createdAt)]);

// Reserved CMS storage. No anonymous write route or dynamic content renderer yet.
export const contentPages = sqliteTable("content_pages", {
  slug: text().notNull(),
  revision: integer().notNull(),
  title: text().notNull(),
  body: text().notNull(),
  status: text({ enum: ["draft", "published", "archived"] }).notNull().default("draft"),
  approvedAt: integer("approved_at"),
}, t => [primaryKey({columns: [t.slug, t.revision]}), index("content_pages_status_idx").on(t.status), check("content_pages_approval", sql`${t.status} <> 'published' OR ${t.approvedAt} IS NOT NULL`)]);

export * from "./portal-schema";

export * from "./backoffice-schema";
