import { client, orpc } from "../lib/api";
const options = { retry:false, gcTime:0 } as const;
const internal = orpc.backoffice;
export const officeKey = internal.key();
export const officePages = internal.cms.pages.queryOptions(options);
export const officeMenu = internal.cms.menuGet.queryOptions(options);
export const officeCourses = internal.cms.courses.queryOptions(options);
export const officeHistory = (path:string) => internal.cms.history.queryOptions({...options,input:{path}});
export const officeAccounts = internal.accounts.list.queryOptions(options);
export const officeAudit = internal.accounts.audit.queryOptions(options);
export const trainerQuery = orpc.trainer.overview.queryOptions(options);
export const siteKey = orpc.cms.key();
export const sitePage = (path:string) => orpc.cms.page.queryOptions({...options,input:{path}});
export const siteMenu = orpc.cms.menu.queryOptions(options);
export const office = client.backoffice;
export const trainer = client.trainer;

export const learnerPreview = (id:string) => internal.accounts.learnerPreview.queryOptions({...options,input:{id}});

export const officeDraft = (path:string) => internal.cms.pageDraft.queryOptions({...options,input:{path}});
