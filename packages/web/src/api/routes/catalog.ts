import { and, asc, eq, isNotNull } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { z } from "zod";
import { base } from "../__core/app";
import { getDatabase, type makeDatabase } from "../database/connection";
import { courses } from "../database/schema";
import { courseSlug } from "../../shared/public";

const publicFields = {
  slug: courses.slug, title: courses.title, summary: courses.summary, category: courses.category,
  modality: courses.modality, durationHours: courses.durationHours, location: courses.location, availability: courses.availability,
};
const publication = and(eq(courses.status, "published"), isNotNull(courses.approvedAt));
async function readCatalog<T>(fn: () => Promise<T>) {
  try { return await fn(); } catch {
    console.error("[formaronline] catalog.read_failed");
    throw new ORPCError("SERVICE_UNAVAILABLE");
  }
}
export function catalogRoutes(database: () => ReturnType<typeof makeDatabase> | Promise<ReturnType<typeof makeDatabase>> = getDatabase) {
  return {
    list: base.handler(() => readCatalog(async () => (await database()).select(publicFields).from(courses).where(publication).orderBy(asc(courses.title)))),
    detail: base.input(z.object({ slug: courseSlug })).handler(async ({ input }) => {
      const [course] = await readCatalog(async () => (await database()).select({ ...publicFields, description: courses.description }).from(courses)
        .where(and(publication, eq(courses.slug, input.slug))).limit(1));
      if (!course) throw new ORPCError("NOT_FOUND");
      return course;
    }),
  };
}

export const catalog = catalogRoutes();
