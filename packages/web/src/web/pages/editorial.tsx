import { BookOpen, ClipboardCheck, Compass, Route, Shield, TriangleAlert } from "lucide-react";
import { ButtonLink, PageHeading } from "../components/layout";

const services = [
  ["Consultoria", "Apoio na análise de necessidades e na identificação de prioridades de intervenção.", Compass],
  ["Planeamento estratégico", "Apoio na definição de objetivos, prioridades e planos de ação.", Route],
  ["Gestão de crise", "Preparação da resposta a situações críticas, com atenção a responsabilidades e procedimentos.", TriangleAlert],
  ["Planeamento e gestão de riscos", "Identificação e avaliação de riscos e preparação de medidas de prevenção e resposta.", Shield],
] as const;

export function Company() {
  return <><PageHeading slug="Empresa" title="Empresa" intro="A FORMARONLINE reúne formação profissional e consultoria no mesmo ponto de contacto."/>
    <section className="wrap content-section split-section"><div><span className="eyebrow"><i/> SOBRE NÓS</span><h2>Aprender.<br/>Planear.<br/>Decidir.</h2></div><div><p>Na formação profissional, o ponto de partida é a competência a desenvolver. Na consultoria, é o problema que precisa de ser analisado ou a decisão que precisa de ser preparada.</p><p>Conheça as duas áreas ou fale connosco para esclarecer uma necessidade concreta.</p><div className="inline-buttons"><ButtonLink to="/formacoes">Ver formações</ButtonLink><ButtonLink to="/consultoria" variant="outline">Ver consultoria</ButtonLink></div></div></section></>;
}

export function Consulting() {
  return <><PageHeading slug="Consultoria" title="Consultoria" intro="Apoio à decisão em planeamento, gestão de crise e gestão de riscos."/>
    <section className="wrap content-section"><span className="eyebrow"><i/> ÁREAS DE CONSULTORIA</span><div className="service-grid">{services.map(([name,desc,Icon], i) => <article key={name}><div><Icon size={26} aria-hidden="true"/><span>0{i+1}</span></div><h2>{name}</h2><p>{desc}</p></article>)}</div><ButtonLink to="/contactos?assunto=Consultoria" variant="blue">Falar sobre consultoria</ButtonLink></section></>;
}

export function Preparation() {
  return <><PageHeading slug="Testes de preparação" title="Testes de preparação" intro="Esta área destina-se a reunir recursos de preparação validados pela FORMARONLINE."/>
    <section className="wrap content-section"><div className="empty-panel"><ClipboardCheck size={28} aria-hidden="true"/><h2>Não há testes disponíveis nesta área.</h2><p>Não estão publicados simuladores nem recursos externos. Consulte os contactos gerais se precisar de esclarecer uma questão sobre preparação.</p><ButtonLink to="/contactos?assunto=Testes+de+prepara%C3%A7%C3%A3o" variant="blue">Pedir informações</ButtonLink></div></section></>;
}

export function NotFound() {
  return <><PageHeading slug="Página não encontrada" title="Página não encontrada" intro="O endereço pode estar incorreto ou a página pode já não estar disponível."/><section className="wrap content-section"><div className="empty-panel"><BookOpen size={25} aria-hidden="true"/><ButtonLink to="/">Voltar ao início</ButtonLink></div></section></>;
}
