import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, BookOpen, ChevronRight, GraduationCap, Layers3, LockKeyhole, LogOut, ShieldCheck } from "lucide-react";
import { Link, Redirect, useLocation } from "wouter";
import { addMaterial, adminOverview, createClass, enroll, learnerOverview, portalAuth, portalKey, portalMe } from "../queries/portal";

import { AccountsAdmin, AuditAdmin, ClassEdit, MaterialEdit, SiteAdmin, TrainerArea, Unenroll } from "./backoffice";
import { learnerPreview } from "../queries/backoffice";

const destinations = { admin: "/administracao", learner: "/formandos", trainer: "/formadores" };
const messages: Record<string, string> = {
  BAD_REQUEST: "Confirme os campos e tente novamente.", NOT_FOUND: "Não foi possível encontrar a turma ou o formando.",
  FORBIDDEN: "Esta conta não tem acesso a esta área.", UNAUTHORIZED: "A sessão terminou. Volte a entrar.",
};
function errorCode(error: unknown) { return error && typeof error === "object" && "code" in error ? String(error.code) : ""; }
function errorText(error: unknown) { return messages[errorCode(error)] ?? "O serviço não respondeu. Tente novamente."; }
function field(form: FormData, name: string) { return String(form.get(name) ?? ""); }

function PreviewLabel() { return <div className="portal-kicker"><span/> AMBIENTE DE TESTE</div>; }

function Login() {
  const [step, setStep] = useState<"password" | "totp">("password");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const qc = useQueryClient();
  const [, navigate] = useLocation();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError("");
    const values = new FormData(event.currentTarget);
    try {
      const result = step === "password"
        ? await portalAuth.signIn.email({ email: field(values, "email"), password: field(values, "password"), rememberMe: false })
        : await portalAuth.twoFactor.verifyTotp({ code: field(values, "code") });
      if (result.error) {
        setError(result.error.status === 429 ? "Demasiadas tentativas. Aguarde um minuto e tente novamente." :
          result.error.status >= 500 ? "O acesso está temporariamente indisponível." :
          step === "password" ? "Não foi possível entrar com estas credenciais." : "Código inválido ou pedido expirado. Tente novamente ou volte ao início.");
        return;
      }
      if (result.data && "twoFactorRedirect" in result.data && result.data.twoFactorRedirect) { setStep("totp"); return; }
      await qc.cancelQueries({ queryKey: portalKey });
      qc.removeQueries({ queryKey: portalKey });
      const viewer = await qc.fetchQuery(portalMe);
      navigate(destinations[viewer.role], { replace: true });
    } catch (err) { setError(errorText(err)); }
    finally { setBusy(false); }
  }
  return <section className="wrap portal-login">
    <div className="portal-cover"><PreviewLabel/><div><LockKeyhole size={33} aria-hidden="true"/><h1>Área<br className="portal-break"/> reservada<span>.</span></h1><p>Uma entrada. A plataforma encaminha-o para a área associada à sua conta.</p></div>
      <div className="portal-roles"><div><ShieldCheck size={20} aria-hidden="true"/><div><strong>Administração</strong><small>Site, contas e turmas</small></div></div><div><GraduationCap size={20} aria-hidden="true"/><div><strong>Formandos</strong><small>As suas turmas e materiais</small></div></div><div><BookOpen size={20} aria-hidden="true"/><div><strong>Formadores</strong><small>Turmas que lhe foram atribuídas</small></div></div></div>
    </div>
    <div className="form-panel portal-access"><span className="eyebrow"><i/> {step === "password" ? "ACESSO À PLATAFORMA" : "ENTRADA SEGURA · PASSO 2"}</span>
      <h2>{step === "password" ? "Entrar" : "Verificação em dois passos"}</h2>
      <p>{step === "password" ? "Use apenas a conta fictícia disponibilizada para o ensaio. Não existe registo público." : "Introduza o código de seis dígitos da aplicação de autenticação."}</p>
      <form onSubmit={submit} key={step} className="portal-form">
        {step === "password" ? <><div><label id="portal-email-label" htmlFor="portal-email">E-mail</label><input id="portal-email" aria-labelledby="portal-email-label" name="email" type="email" autoComplete="username" maxLength={254} required/></div><div><label id="portal-password-label" htmlFor="portal-password">Palavra-passe</label><input id="portal-password" aria-labelledby="portal-password-label" name="password" type="password" autoComplete="current-password" required/></div></> : <div><label id="portal-code-label" htmlFor="portal-code">Código de autenticação</label><input id="portal-code" aria-labelledby="portal-code-label" name="code" inputMode="numeric" pattern="[0-9]{6}" minLength={6} maxLength={6} autoComplete="one-time-code" required/></div>}
        {error && <p className="form-alert" role="alert">{error}</p>}
        <button type="submit" className="button button-dark" disabled={busy}>{busy ? "A verificar…" : step === "password" ? "Entrar" : "Verificar e entrar"}<ArrowUpRight size={17} aria-hidden="true"/></button>
        {step === "totp" && <button className="portal-back" type="button" disabled={busy} onClick={() => { setError(""); setStep("password"); }}>Voltar ao início</button>}
      </form>
      <div className="portal-access-note"><ShieldCheck size={18} aria-hidden="true"/> O acesso de Administração exige um segundo fator.</div>
    </div>
  </section>;
}

function Actions({ data }: { data: NonNullable<ReturnType<typeof useAdmin>["data"]> }) {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: adminOverview.queryKey });
  const create = useMutation({ ...createClass, onSuccess: invalidate });
  const assign = useMutation({ ...enroll, onSuccess: invalidate });
  const material = useMutation({ ...addMaterial, onSuccess: invalidate });
  async function submit(event: FormEvent<HTMLFormElement>, action: (values: FormData) => Promise<unknown>) {
    event.preventDefault(); const form = event.currentTarget;
    try { await action(new FormData(form)); form.reset(); } catch { /* the mutation exposes the error */ }
  }
  const state = (mutation: typeof create | typeof assign | typeof material, success: string) => mutation.isError
    ? <p className="form-alert" role="alert">{errorText(mutation.error)}</p> : mutation.isSuccess ? <output className="portal-confirm">{success}</output> : null;
  const classOptions = data.classes.map(item => <option key={item.id} value={item.id}>{item.name}</option>);
  return <aside className="portal-actions" aria-label="Gerir turmas">
    <form className="form-panel portal-form" onSubmit={e => void submit(e, v => create.mutateAsync({ name: field(v, "name"), description: field(v, "description") }))}>
      <h3>Criar turma</h3><div><label id="class-name-label" htmlFor="class-name">Nome</label><input id="class-name" aria-labelledby="class-name-label" name="name" required maxLength={120}/></div><div><label id="class-description-label" htmlFor="class-description">Descrição</label><textarea id="class-description" aria-labelledby="class-description-label" name="description" required maxLength={1200}/></div>
      {state(create, "Turma criada.")}<button className="button button-dark" disabled={create.isPending}>Criar turma<ChevronRight size={16} aria-hidden="true"/></button>
    </form>
    <form className="form-panel portal-form" onSubmit={e => void submit(e, v => assign.mutateAsync({ classId: field(v, "class"), userId: field(v, "learner") }))}>
      <h3>Matricular formando</h3>{(!data.classes.length || !data.learners.length) && <p>É necessária uma turma e uma conta de formando.</p>}
      <div><label id="enroll-class-label" htmlFor="enroll-class">Turma</label><select id="enroll-class" aria-labelledby="enroll-class-label" name="class" required defaultValue=""><option value="" disabled>Selecionar turma</option>{classOptions}</select></div>
      <div><label id="enroll-learner-label" htmlFor="enroll-learner">Formando</label><select id="enroll-learner" aria-labelledby="enroll-learner-label" name="learner" required defaultValue=""><option value="" disabled>Selecionar formando</option>{data.learners.map(item => <option key={item.id} value={item.id}>{item.name} · {item.email}</option>)}</select></div>
      {state(assign, "Matrícula confirmada.")}<button className="button button-dark" disabled={assign.isPending || !data.classes.length || !data.learners.length}>Matricular<ChevronRight size={16} aria-hidden="true"/></button>
    </form>
    <form className="form-panel portal-form" onSubmit={e => void submit(e, v => material.mutateAsync({ classId: field(v, "class"), title: field(v, "title"), body: field(v, "body") }))}>
      <h3>Adicionar material</h3><div><label id="material-class-label" htmlFor="material-class">Turma</label><select id="material-class" aria-labelledby="material-class-label" name="class" required defaultValue=""><option value="" disabled>Selecionar turma</option>{classOptions}</select></div>
      <div><label id="material-title-label" htmlFor="material-title">Título</label><input id="material-title" aria-labelledby="material-title-label" name="title" required maxLength={140}/></div><div><label id="material-body-label" htmlFor="material-body">Texto do material</label><textarea id="material-body" aria-labelledby="material-body-label" name="body" required maxLength={6000}/></div>
      {state(material, "Material adicionado.")}<button className="button button-dark" disabled={material.isPending || !data.classes.length}>Adicionar material<ChevronRight size={16} aria-hidden="true"/></button>
    </form>
  </aside>;
}
const useAdmin = () => useQuery(adminOverview);
function Admin() {
  const view = useAdmin();
  if (view.isError || !view.data) return <DataStatus pending={view.isPending} error={view.error} retry={() => void view.refetch()}/>;
  const { data } = view;
  return <div className="portal-work"><div className="portal-inventory"><div className="portal-metrics">{[[data.classes.length, "Turmas"], [data.learners.length, "Formandos"], [data.materials.length, "Materiais"]].map(([count, label]) => <div key={label}><strong>{count}</strong><span>{label}</span></div>)}</div>
    <h2>Turmas</h2>{!data.classes.length && <div className="portal-card"><Layers3 size={24} aria-hidden="true"/><p>Ainda não há turmas.</p></div>}
    {data.classes.map(item => <article className="portal-card" key={item.id}><h3>{item.name}</h3><p>{item.description}</p><h4>Formandos</h4><ul>{data.enrollments.filter(e => e.classId === item.id).map(e => <li key={e.userId}>{data.learners.find(l => l.id === e.userId)?.name ?? "Conta não disponível"} <Unenroll classId={item.id} userId={e.userId}/></li>)}</ul>{!data.enrollments.some(e => e.classId === item.id) && <p>Sem matrículas.</p>}<h4>Materiais</h4>{data.materials.filter(m => m.classId === item.id).map(m => <MaterialEdit key={m.id} item={m}/>)}{!data.materials.some(m => m.classId === item.id) && <p>Sem materiais.</p>}<ClassEdit item={item}/></article>)}
  </div><Actions data={data}/></div>;
}
function Learner() {
  const view = useQuery(learnerOverview);
  if (view.isError || !view.data) return <DataStatus pending={view.isPending} error={view.error} retry={() => void view.refetch()}/>;
  return <LearnerView data={view.data}/>;
}
function LearnerView({data}:{data:NonNullable<ReturnType<typeof useLearnerData>["data"]>}) {
  return <div className="portal-inventory"><h2>As minhas turmas</h2>{!data.classes.length && <div className="portal-card"><BookOpen size={24} aria-hidden="true"/><p>Ainda não está inscrito em nenhuma turma.</p></div>}
    {data.classes.map(item => <article className="portal-card" key={item.id}><h3>{item.name}</h3><p>{item.description}</p><h4>Materiais da turma</h4>{!item.materials.length && <p>Ainda não há materiais nesta turma.</p>}
      {item.materials.map(resource => <details key={resource.id}><summary>{resource.title}</summary><p>{resource.body}</p></details>)}
    </article>)}
  </div>;
}
function useLearnerData(){return useQuery(learnerOverview);}
function LearnerPreview({id}:{id:string}){
  const [show,setShow] = useState(false);
  const view=useQuery({...learnerPreview(id),enabled:show});
  return <section className="portal-card"><button type="button" className="button button-outline" aria-expanded={show} onClick={()=>setShow(!show)}>{show?"Fechar pré-visualização":"Pré-visualizar área do formando"}</button>{show&&<><p>Consulta sem alterar o utilizador da sessão.</p>{!view.isError&&view.data?<LearnerView data={view.data}/>:<DataStatus pending={view.isPending} error={view.error} retry={()=>void view.refetch()}/>}</>}</section>;
}
function AdminDashboard(){const [tab,setTab]=useState("classes");return <><nav className="bo-tabs" aria-label="Secções de Administração">{[["classes","Turmas"],["site","Site público"],["accounts","Contas e perfis"],["audit","Auditoria"]].map(([key,label])=><button className="button" type="button" aria-pressed={key===tab} key={key} onClick={()=>setTab(key)}>{label}</button>)}</nav>{tab==="classes"?<Admin/>:tab==="site"?<SiteAdmin/>:tab==="accounts"?<AccountsAdmin preview={id=><LearnerPreview id={id}/>}/>:<AuditAdmin/>}</>;}
function DataStatus({ pending, error, retry }: { pending: boolean; error: unknown; retry: () => void }) {
  if (pending) return <output>A carregar a área reservada…</output>;
  return <div className="portal-card"><p role="alert">{errorText(error)}</p><button className="button button-outline" onClick={retry}>Tentar novamente</button></div>;
}

export default function Portal() {
  const [path] = useLocation();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [signoutError, setSignoutError] = useState("");
  const viewer = useQuery(portalMe);
  async function signOut() {
    setBusy(true); setSignoutError("");
    try {
      const out = await portalAuth.signOut();
      if (out.error) throw out.error;
      await qc.cancelQueries({ queryKey: portalKey });
      qc.clear();
      window.location.replace("/area-reservada");
    } catch { setSignoutError("Não foi possível terminar a sessão. Tente novamente."); setBusy(false); }
  }
  if (!import.meta.env.DEV) return <section className="wrap content-section"><h1>Área reservada</h1><p>O acesso ainda não está disponível.</p></section>;
  if (viewer.isPending) return <section className="wrap content-section"><output>A verificar o acesso…</output></section>;
  if (viewer.isError || !viewer.data) {
    if (errorCode(viewer.error) === "UNAUTHORIZED") return path === "/area-reservada" ? <Login/> : <Redirect to="/area-reservada" replace/>;
    return <section className="wrap content-section"><h1>Área reservada</h1><DataStatus pending={false} error={viewer.error} retry={() => void viewer.refetch()}/></section>;
  }
  const home = destinations[viewer.data.role];
  if (path === "/area-reservada") return <Redirect to={home} replace/>;
  const correct = path === home;
  const title = path === destinations.admin ? "Administração" : path === destinations.trainer ? "Área de formadores" : "Área de formandos";
  return <section className="wrap portal-dashboard"><header className="portal-dashboard-head"><div><PreviewLabel/><h1>{title}</h1><p>{correct ? `Sessão de ${viewer.data.name}` : "O seu perfil não dá acesso a esta área."}</p></div>
    <div><button type="button" className="button button-outline" disabled={busy} onClick={() => void signOut()}><LogOut size={17} aria-hidden="true"/>{busy ? "A sair…" : "Terminar sessão"}</button>{signoutError && <p className="form-alert" role="alert">{signoutError}</p>}</div></header>
    {correct ? (viewer.data.role === "admin" ? <AdminDashboard/> : viewer.data.role === "trainer" ? <TrainerArea/> : <Learner/>) : <div className="portal-card"><Link className="text-link" to={home}>Ir para a minha área <ChevronRight size={16} aria-hidden="true"/></Link></div>}
  </section>;
}
