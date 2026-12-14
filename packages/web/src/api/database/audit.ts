import type { makeDatabase } from "./connection";
import { adminAudit } from "./backoffice-schema";

export function audit(db: ReturnType<typeof makeDatabase>, actor: string, action: string, target: string) {
  return db.insert(adminAudit).values({ id: crypto.randomUUID(), actor, action, target, at: Date.now() });
}
