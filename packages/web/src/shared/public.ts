import { z } from "zod";

export const subjects = ["Formações", "Consultoria", "Testes de preparação", "Outro assunto"] as const;
export const privacyVersion = "contactos-v1";
export const contactInput = z.object({
  id: z.uuidv4(),
  name: z.string().trim().min(2).max(120),
  email: z.email().trim().toLowerCase().max(254),
  phone: z.string().trim().max(30).refine(v => !v || (/^[+\d ().-]+$/.test(v) && v.replace(/\D/g, "").length >= 6)).optional(),
  subject: z.enum(subjects),
  message: z.string().trim().min(10).max(3000),
  acknowledged: z.literal(true),
});
export const courseSlug = z.string().min(1).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const syntheticPrivacyVersion = "contactos-v1-turso-teste";
export const syntheticName = "Pessoa Fictícia";
export const syntheticMessage = "Pedido sintético para verificar a persistência na base de testes.";
export const syntheticEmail = (id: string) => `teste-${id}@example.test`;
export function isSyntheticContact(input: z.infer<typeof contactInput>) {
  return input.name === syntheticName && input.email === syntheticEmail(input.id) && !input.phone && input.message === syntheticMessage;
}
