import { useEffect, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { publicPages, type CmsDocument } from "../../shared/backoffice";
import { sitePage } from "../queries/backoffice";
import { nav, PageHeading } from "./layout";
import { legalTitles } from "../legal-links";
import { NotFound } from "../pages/editorial";

export function CmsView({ content }: {content:CmsDocument}) {
  return <><PageHeading slug={content.title} title={content.title} intro={content.description}/><section className="wrap cms-blocks">{content.blocks.map(item => <article key={item.id} className="cms-block" data-theme={item.theme}>
    {item.type === "photo" && <img src={item.image} alt={item.alt} loading="lazy"/>}<h2>{item.title}</h2>{item.body && <p>{item.body}</p>}{item.type === "callout" && item.href && <Link className="button button-outline" href={item.href}>Saber mais</Link>}
  </article>)}</section></>;
}
const titles: Record<string, string> = { ...Object.fromEntries(nav), "/area-reservada": "Área reservada", "/administracao": "Administração", "/formandos": "Área de formandos", "/formadores": "Área de formadores", ...legalTitles };
export function CmsPublished({children,supplements}:{children:ReactNode;supplements:Record<string,ReactNode>}) {
  const [path] = useLocation();
  const custom = /^\/paginas\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path);
  const permanent = Object.prototype.hasOwnProperty.call(legalTitles, path);
  const query = useQuery({...sitePage(path),enabled: !permanent && import.meta.env.DEV && (publicPages.includes(path) || (custom&&path.length<=75))});
  const content = permanent ? undefined : query.data?.content;
  const archived = !permanent && query.data?.archived;
  useEffect(() => {
    const title = content?.title ?? (archived ? "Página não encontrada" : titles[path] ?? (path.startsWith("/formacoes/") ? "Ficha de formação" : "Página não encontrada"));
    window.document.title = !content && !archived && path === "/" ? "FORMARONLINE — Formação profissional e consultoria" : `${title} | FORMARONLINE`;
    if (!content) return;
    const el = window.document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const oldDescription = el?.content;
    if(el) el.content = content.description;
    return () => { if(el && oldDescription !== undefined) el.content = oldDescription; };
  },[path,archived,content]);
  if (content) return <><CmsView content={content}/>{supplements[path]}</>;
  if (archived) return <NotFound/>;
  if (import.meta.env.DEV && custom && path.length<=75 && query.isPending) return <output className="wrap content-section">A carregar página…</output>;
  return custom ? <NotFound/> : children;
}
