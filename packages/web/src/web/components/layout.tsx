import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, LockKeyhole, Menu, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { siteMenu } from "../queries/backoffice";
import { Link, useLocation } from "wouter";
import { FooterNavigation } from "./footer-navigation";
import { FooterResources } from "./footer-resources";

export const nav = [
  ["/", "Início"], ["/empresa", "Empresa"], ["/formacoes", "Formações"],
  ["/consultoria", "Consultoria"], ["/testes-de-preparacao", "Testes de preparação"], ["/contactos", "Contactos"],
] as const;

export const footerLinks = [{path:"/formacoes",label:"Formações"},{path:"/consultoria",label:"Consultoria"},{path:"/contactos",label:"Contactos"},{path:"/privacidade",label:"Privacidade"},{path:"/informacao-legal",label:"Informação legal"}];

export function ButtonLink({ to, children, variant = "dark" }: { to: string; children: ReactNode; variant?: "dark"|"blue"|"light"|"outline" }) {
  return <Link href={to} className={`button button-${variant}`}>{children}<ArrowUpRight size={18} aria-hidden="true" /></Link>;
}
export function Shell({ children }: { children: ReactNode }) {
  const [current] = useLocation();
  const config=useQuery({...siteMenu,enabled:import.meta.env.DEV}).data;
  const header=config?.header ?? nav.map(([path,label])=>({path,label}));
  const footer=config?.footer ?? footerLinks;
  const [menu, setMenu] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const previous = useRef(current);
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    setMenu(false);
    if (previous.current !== current) {
      previous.current = current;
      window.scrollTo({ top: 0, behavior: "instant" });
      main.current?.focus({ preventScroll: true });
    }
  }, [current]);
  useEffect(() => {
    if (!menu) return;
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setMenu(false); toggle.current?.focus(); } };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [menu]);
  return <>
    <a className="skip-link" href="#conteudo">Saltar para o conteúdo</a>
    <header className="site-header">
      <div className="nav-shell wrap">
        <Link href="/" className="wordmark" aria-label="FORMARONLINE — Início"><img src="/media/formaronline-cabecalho.webp" alt="" width={532} height={119} /></Link>
        <button ref={toggle} type="button" className="nav-toggle" aria-controls="site-nav" aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X size={22} aria-hidden="true"/> : <Menu size={22} aria-hidden="true"/>}<span>Menu</span></button>
        <nav id="site-nav" aria-label="Navegação principal" className={menu ? "open" : ""}>
          {header.map(({path:href,label},i) => {
            const active = current === href || (href !== "/" && current.startsWith(`${href}/`));
            return <Link key={`${href}:${i}`} href={href} onClick={() => setMenu(false)} className={active ? "active" : ""} aria-current={current === href ? "page" : undefined}>{label}</Link>;
          })}
          <Link href="/area-reservada" onClick={() => setMenu(false)} className="reserved" aria-current={current === "/area-reservada" ? "page" : undefined}><LockKeyhole size={14} aria-hidden="true"/> Área reservada <ArrowUpRight size={15} aria-hidden="true"/></Link>
        </nav>
      </div>
    </header>
    <main ref={main} id="conteudo" tabIndex={-1}>{children}</main>
    <footer className="site-footer">
      <div className="wrap footer-main">
        <div className="footer-brand">
          <Link href="/" className="wordmark" aria-label="FORMARONLINE — Início"><img src="/media/formaronline-completo.webp" alt="" width={750} height={477} loading="lazy" /></Link>
          <p>Formação profissional e consultoria.</p>
          {import.meta.env.DEV && <span className="footer-preview"><i/> Pré-visualização</span>}
        </div>
        <FooterNavigation links={footer} current={current} />
      </div>
      <FooterResources />
      <div className="wrap footer-bottom"><span>FORMARONLINE</span><a href="https://unsplash.com/photos/siIP3laJx-o" target="_blank" rel="noreferrer">Fotografia ilustrativa: Unsplash <ArrowUpRight size={12} aria-hidden="true"/></a><span>PT · PORTUGAL</span></div>
    </footer>
  </>;
}
export function PageHeading({ slug, title, intro }: { slug: string; title: string; intro: string }) {
  return <section className="page-heading"><div className="wrap"><div className="breadcrumb"><Link href="/">Início</Link><span aria-hidden="true">/</span>{slug}</div><h1>{title}</h1><p>{intro}</p></div></section>;
}
