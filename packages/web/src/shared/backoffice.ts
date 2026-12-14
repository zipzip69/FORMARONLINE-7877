import { z } from "zod";

export const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(65);
export const txt = (n: number) => z.string().trim().min(1).max(n);
export const actions = ["materials", "roster"] as const;
export const actionLabels = { materials: "Adicionar materiais", roster: "Consultar lista de formandos" };
export const permission = z.enum(actions);
export const overrides = z.object({ materials: z.enum(["inherit", "allow", "deny"]), roster: z.enum(["inherit", "allow", "deny"]) });
export const inherits = { materials: "inherit", roster: "inherit" } as const;
export function permitted(action: typeof actions[number], base: string[], local: z.infer<typeof overrides>) {
  return local[action] === "allow" || (local[action] === "inherit" && base.includes(action));
}
export const publicPages = ["/", "/empresa", "/formacoes", "/consultoria", "/testes-de-preparacao", "/contactos", "/privacidade", "/informacao-legal"];
export const pagePath = z.string().max(75).refine(v => publicPages.includes(v) || /^\/paginas\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v));
export const mediaLibrary = ["/media/estrada.webp"];
export const photoMaxChars = 144_000;
export const imageSource = z.string().max(photoMaxChars + 25).refine(s => {
  if (mediaLibrary.includes(s)) return true;
  if (!/^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/.test(s)) return false;
  try { const header=atob(s.slice(23,39)); return header.startsWith("RIFF") && header.slice(8,12) === "WEBP"; } catch { return false; }
});
export const block = z.object({ id: z.uuid(), type: z.enum(["text", "photo", "callout"]), theme: z.enum(["paper", "mint", "forest"]), title: txt(120), body: z.string().max(3000), image: imageSource.or(z.literal("")), alt: z.string().max(160), href: pagePath.or(z.literal("/area-reservada")).or(z.literal("")) }).refine(b => b.type !== "photo" || (!!b.image && !!b.alt.trim()), { message: "A fotografia exige imagem e texto alternativo." });
export const document = z.object({ title: txt(120), description: txt(250), blocks: z.array(block).max(24) }).refine(d => d.blocks.reduce((total,b)=>total+b.image.length,0) <= 432_000 && new Set(d.blocks.map(b=>b.id)).size===d.blocks.length);
export const navigation = z.object({ header: z.array(z.object({ label: txt(60), path: pagePath })).max(10), footer: z.array(z.object({ label: txt(60), path: pagePath })).max(12) });
export type CmsDocument = z.infer<typeof document>;
export type CmsNavigation = z.infer<typeof navigation>;

export const courseFields = z.object({ slug, title: txt(120), summary: txt(300), description: txt(6000), category: txt(80), modality: z.string().max(80), durationHours: z.number().int().positive().max(10000).nullable(), location: z.string().max(120), availability: z.enum(["open","closed"]) });
