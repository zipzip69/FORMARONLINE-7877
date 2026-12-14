import { orpc } from "../lib/api";

export const catalogQuery = orpc.catalog.list.queryOptions({ retry: false });
export const courseQuery = (slug: string) => orpc.catalog.detail.queryOptions({ input: { slug }, retry: false });
export const contactMutation = orpc.contact.submit.mutationOptions({ retry: false });
