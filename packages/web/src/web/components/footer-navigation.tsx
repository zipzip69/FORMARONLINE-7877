import { ArrowRight, BriefcaseBusiness, Building2, ClipboardList, Cookie, FileText, GraduationCap, House, Link2, Mail, ShieldCheck, type LucideIcon } from "lucide-react";
import { Link } from "wouter";
import { legalLinks } from "../legal-links";
import { useCookiePreferences } from "./cookie-preferences";

type FooterLink = { path: string; label: string };

const routeIcons: Record<string, LucideIcon> = {
  "/": House,
  "/empresa": Building2,
  "/formacoes": GraduationCap,
  "/consultoria": BriefcaseBusiness,
  "/testes-de-preparacao": ClipboardList,
  "/contactos": Mail,
  "/privacidade": ShieldCheck,
  "/informacao-legal": FileText,
};
const information = new Set<string>(["/contactos", ...legalLinks.map(({path}) => path)]);

export function FooterNavigation({ links, current }: { links: FooterLink[]; current: string }) {
  const open = useCookiePreferences();
  const groups = [
    { id: "rodape-ligacoes", title: "Ligações rápidas", links: links.filter(({ path }) => !information.has(path)) },
    { id: "rodape-informacoes", title: "Informações", links: [{ path: "/contactos", label: "Contactos" }, ...legalLinks] },
  ];
  return groups.filter((group) => group.links.length > 0).map((group) => (
    <nav className="footer-navigation" key={group.id} aria-labelledby={group.id}>
      <h2 id={group.id} className="footer-heading">{group.title}</h2>
      <ul>
        {group.links.map(({ path, label }, i) => {
          const Icon = routeIcons[path] ?? Link2;
          return (
            <li key={`${path}:${i}`}>
              <Link className="footer-nav-link" href={path} aria-current={current === path ? "page" : undefined}>
                <span className="footer-icon" aria-hidden="true"><Icon size={16} /></span>
                <span>{label}</span>
                <ArrowRight size={13} className="footer-nav-arrow" aria-hidden="true" />
              </Link>
            </li>
          );
        })}
        {group.id === "rodape-informacoes" && <li><button id="cookie-footer-trigger" type="button" className="footer-nav-link" onClick={open}><span className="footer-icon" aria-hidden="true"><Cookie size={16}/></span><span>Preferências de cookies</span><ArrowRight size={13} className="footer-nav-arrow" aria-hidden="true"/></button></li>}
      </ul>
    </nav>
  ));
}
