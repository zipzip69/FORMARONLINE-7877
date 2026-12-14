import { useRef, useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { ArrowUpRight, Check, Info, ShieldCheck } from "lucide-react";
import { Link } from "wouter";
import { contactInput, subjects, syntheticName, syntheticEmail, syntheticMessage } from "../../shared/public";
import { BusinessContacts } from "../components/business-contacts";
import { PageHeading } from "../components/layout";
import { contactMutation } from "../queries/public";

declare const __FORMAR_SYNTHETIC__: boolean;
declare const __FORMAR_CONTACT_PAUSED__: boolean;
const synthetic = __FORMAR_SYNTHETIC__;

type Field = "name" | "email" | "phone" | "subject" | "message" | "acknowledged";
const messages: Record<Field, string> = {
  name: "Indique um nome com pelo menos 2 caracteres.", email: "Indique um endereço de e-mail válido.",
  phone: "Indique um número válido ou deixe em branco.", subject: "Selecione um assunto.",
  message: "Escreva uma mensagem entre 10 e 3000 caracteres.", acknowledged: "Confirme que leu a informação de privacidade.",
};
const fields = Object.keys(messages) as Field[];

export default function Contact({hideHeading=false}:{hideHeading?:boolean}={}) {
  const mutation = useMutation(contactMutation);
  const [issues, setIssues] = useState<Partial<Record<Field, string>>>({});
  const id = useRef<string | null>(null);
  const [testId, setTestId] = useState(() => synthetic ? crypto.randomUUID() : "");
  const sending = useRef(false);
  const lastPayload = useRef<string | null>(null);
  const success = useRef<HTMLDivElement>(null);
  const params = new URLSearchParams(window.location.search);
  const subject = subjects.find(s => s === params.get("assunto")) ?? "";
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const candidateId = id.current ?? (synthetic ? testId : crypto.randomUUID());
    const payload = { ...Object.fromEntries(data), acknowledged: data.get("acknowledged") === "on" };
    const input = contactInput.safeParse({ ...payload, id: candidateId });
    if (!input.success) {
      const error: Partial<Record<Field, string>> = {};
      input.error.issues.forEach(issue => {
        const field = fields.find(f => f === issue.path[0]);
        if (field) error[field] = messages[field];
      });
      setIssues(error);
      form.querySelector<HTMLElement>(`[name=${fields.find(f => error[f]) ?? "name"}]`)?.focus();
      return;
    }
    const { id: _, ...normalized } = input.data;
    const fingerprint = JSON.stringify(synthetic ? { subject: normalized.subject } : normalized);
    id.current = lastPayload.current !== null && lastPayload.current !== fingerprint ? crypto.randomUUID() : candidateId;
    const email = synthetic ? syntheticEmail(id.current) : normalized.email;
    if (synthetic && id.current !== testId) setTestId(id.current);
    setIssues({});
    sending.current = true;
    lastPayload.current = fingerprint;
    mutation.mutate({ ...normalized, email, id: id.current }, { onSettled: () => { sending.current = false; }, onSuccess: () => requestAnimationFrame(() => success.current?.focus()) });
  }
  function fieldProps(name: Field) { return { id: name, name, "aria-invalid": !!issues[name], "aria-describedby": issues[name] ? `${name}-error` : undefined }; }
  function error(name: Field) { return issues[name] && <small className="field-error" id={`${name}-error`}>{issues[name]}</small>; }
  if (__FORMAR_CONTACT_PAUSED__) return <>{!hideHeading&&<PageHeading slug="Contactos" title="Contactos" intro="Contactos gerais para formação, consultoria e apoio à plataforma."/>}<section className="wrap content-section contact-preview"><div><h2>Contactos gerais</h2><BusinessContacts/></div><div className="empty-panel"><Info size={26} aria-hidden="true"/><h2>Formulário indisponível</h2><p>O envio de pedidos pelo sítio está desativado nesta pré-visualização.</p><Link href="/privacidade" className="text-link">Informação de privacidade <ArrowUpRight size={17} aria-hidden="true"/></Link></div></section></>;
  return <>{!hideHeading&&<PageHeading slug="Contactos" title="Contactos" intro={import.meta.env.DEV ? "Experimente o formulário. Esta pré-visualização não recebe pedidos reais." : "Tem uma questão sobre formação, consultoria ou os testes de preparação? Use o formulário para a colocar."}/>}
    <section className="wrap form-layout">
      <aside><span className="eyebrow"><i/> PONTO DE CONTACTO</span><h2>{synthetic ? "Teste o envio" : "Como podemos ajudar?"}</h2><p>{synthetic ? "Escolha um assunto e leia a informação de privacidade antes de enviar o pedido de teste." : "Escolha o assunto e descreva a sua questão. Não inclua documentos, palavras-passe ou dados sensíveis."}</p>{import.meta.env.DEV && <div className="notice"><Info size={21} aria-hidden="true"/><div><strong>Formulário de teste</strong><p>{synthetic ? "Os dados abaixo são fictícios e fixos. O pedido é guardado no Turso de testes, sem envio por e-mail nem encaminhamento à entidade." : "Use apenas dados fictícios. Os pedidos ficam na base local desta demonstração; não são enviados por e-mail nem encaminhados para a entidade."}</p></div></div>}</aside>
      <div className="form-panel">
        {mutation.isSuccess ? <div className="form-success" ref={success} tabIndex={-1}><Check size={31} aria-hidden="true"/><h2>Pedido registado.</h2><p>{import.meta.env.DEV ? "O pedido de teste foi guardado nesta demonstração." : "O pedido foi guardado com a referência abaixo."}</p><code>{mutation.data.reference}</code><button className="button button-dark" onClick={() => { id.current = null; lastPayload.current = null; if (synthetic) setTestId(crypto.randomUUID()); mutation.reset(); requestAnimationFrame(() => document.getElementById("subject")?.focus()); }}>Escrever novo pedido<ArrowUpRight size={18} aria-hidden="true"/></button></div> : <form onSubmit={submit} noValidate>
          <p className="form-note">Os campos assinalados com <span aria-hidden="true">*</span> são obrigatórios.</p>
          {Object.keys(issues).length > 0 && <p role="alert" className="form-alert">Verifique os campos assinalados.</p>}
          <fieldset disabled={mutation.isPending}>
            <div className="form-grid"><div><label htmlFor="name">Nome *</label><input {...fieldProps("name")} autoComplete={import.meta.env.DEV ? "off" : "name"} readOnly={synthetic} defaultValue={synthetic ? syntheticName : undefined} required maxLength={120}/>{error("name")}</div>
            <div><label htmlFor="email">E-mail *</label><input {...fieldProps("email")} type="email" autoComplete={import.meta.env.DEV ? "off" : "email"} readOnly={synthetic} value={synthetic ? syntheticEmail(testId) : undefined} required maxLength={254}/>{error("email")}</div>
            {!synthetic && <div><label htmlFor="phone">Telefone <span>(opcional)</span></label><input {...fieldProps("phone")} type="tel" autoComplete={import.meta.env.DEV ? "off" : "tel"} maxLength={30}/>{error("phone")}</div>}
            <div><label htmlFor="subject">Assunto *</label><select {...fieldProps("subject")} required defaultValue={subject}><option value="">Selecione um assunto</option>{subjects.map(s => <option key={s}>{s}</option>)}</select>{error("subject")}</div></div>
            <div><label htmlFor="message">Mensagem *</label><textarea {...fieldProps("message")} readOnly={synthetic} defaultValue={synthetic ? syntheticMessage : undefined} required maxLength={3000} rows={6} placeholder="Em que podemos ajudar?"/>{error("message")}</div>
            <div className="privacy-check"><ShieldCheck size={20} aria-hidden="true"/><span>Consulte a <Link href="/privacidade" target="_blank" rel="noopener">informação de privacidade (abre num novo separador)</Link>.</span></div>
            <label className="checkbox"><input type="checkbox" {...fieldProps("acknowledged")} required/><span>Li a informação de privacidade. *</span></label>{error("acknowledged")}
            {mutation.isError && <p role="alert" className="form-alert">{(mutation.error as { code?: string }).code === "TOO_MANY_REQUESTS" ? "Foi atingido o limite de pedidos. Tente novamente mais tarde." : "Não foi possível confirmar o registo. Os campos foram mantidos; tente novamente."}</p>}
            <button className="button button-blue" type="submit" aria-busy={mutation.isPending}>{mutation.isPending ? "A registar…" : import.meta.env.DEV ? "Enviar pedido de teste" : "Enviar pedido"}<ArrowUpRight size={18} aria-hidden="true"/></button>
          </fieldset>
        </form>}
      </div>
    </section></>;
}
