import { createAuthClient } from "better-auth/react";
import { twoFactorClient } from "better-auth/client/plugins";
import { client, orpc } from "../lib/api";

export const portalAuth = createAuthClient({ plugins: [twoFactorClient()] });
const options = { retry: false, gcTime: 0, staleTime: 0 } as const;
export const portalMe = orpc.portal.me.queryOptions(options);
export const adminOverview = orpc.portal.adminOverview.queryOptions(options);
export const learnerOverview = orpc.portal.learnerOverview.queryOptions(options);
export const createClass = orpc.portal.createClass.mutationOptions();
export const enroll = orpc.portal.enroll.mutationOptions();
export const addMaterial = orpc.portal.addMaterial.mutationOptions();
export const portalKey = orpc.portal.key();

export const portalMaterialsAdmin = {edit:client.portal.editMaterial, remove:client.portal.removeMaterial};
