import { sql } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { base } from "../__core/app";
import { getDatabase, isPreview, isTursoPreview, type makeDatabase } from "../database/connection";
import { contactInput, isSyntheticContact, privacyVersion, syntheticPrivacyVersion } from "../../shared/public";

export function contactRoutes(
  database: () => ReturnType<typeof makeDatabase> | Promise<ReturnType<typeof makeDatabase>> = getDatabase,
  enabled = () => isPreview() ? process.env.FORMAR_INSTITUTION_TEST_ACTIVE !== "1" : process.env.FORMAR_PUBLIC_CONTACT_READY === "1",
  syntheticOnly = isTursoPreview,
) {
  return {
    submit: base.input(contactInput).handler(async ({ input }) => {
      if (!enabled()) throw new ORPCError("SERVICE_UNAVAILABLE");
      const synthetic = syntheticOnly();
      if (synthetic && !isSyntheticContact(input)) throw new ORPCError("BAD_REQUEST");
      const version = synthetic ? syntheticPrivacyVersion : privacyVersion;
      const { id, name, email, phone, subject, message } = input;
      const telephone = phone || null;
      const now = Date.now();
      const hourAgo = now - 3_600_000;
      let saved: boolean;
      try {
        const db = await database();
        // One atomic statement for rate limits and idempotent insertion.
        const result = await db.run(sql`
          INSERT INTO contact_requests (id, name, email, phone, subject, message, privacy_version, created_at)
          SELECT ${id}, ${name}, ${email}, ${telephone}, ${subject}, ${message}, ${version}, ${now}
          WHERE (SELECT count(*) FROM contact_requests WHERE created_at > ${hourAgo}) < 60
            AND (SELECT count(*) FROM contact_requests WHERE email = ${email} AND created_at > ${hourAgo}) < 4
          ON CONFLICT(id) DO NOTHING RETURNING id
        `);
        saved = result.rows.length === 1;
        if (!saved) {
          const same = await db.run(sql`SELECT id FROM contact_requests WHERE id = ${id}
            AND privacy_version = ${version} AND name = ${name} AND email = ${email} AND phone IS ${telephone} AND subject = ${subject} AND message = ${message}`);
          saved = same.rows.length === 1;
        }
      } catch {
        console.error("[formaronline] contact.persistence_failed");
        throw new ORPCError("SERVICE_UNAVAILABLE");
      }
      if (!saved) throw new ORPCError("TOO_MANY_REQUESTS");
      return { reference: `FO-${id.toUpperCase()}` };
    }),
  };
}

export const contact = contactRoutes();
