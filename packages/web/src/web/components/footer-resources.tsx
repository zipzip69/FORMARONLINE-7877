import { ArrowUpRight, BriefcaseBusiness, BusFront, FileWarning, Globe2, Landmark, Scale, ShieldCheck, ThumbsUp, type LucideIcon } from "lucide-react";

const groups = [
  {
    id: "ligacoes-institucionais",
    title: "Ligações institucionais",
    links: [
      { label: "IEFP", name: "Instituto do Emprego e Formação Profissional", href: "https://www.iefp.pt/", logo: "iefp.png", icon: BriefcaseBusiness },
      { label: "DGERT", name: "Direção-Geral do Emprego e das Relações de Trabalho", href: "https://www.dgert.gov.pt/", logo: "dgert.png", icon: Landmark },
      { label: "IMT", name: "Instituto da Mobilidade e dos Transportes", href: "https://www.imt-ip.pt/", logo: "imt.svg", icon: BusFront },
      { label: "ANSR", name: "Autoridade Nacional de Segurança Rodoviária", href: "https://ansr.pt/", logo: "ansr.svg", icon: ShieldCheck },
    ],
  },
  {
    id: "apoio-ao-consumidor",
    title: "Apoio ao consumidor",
    links: [
      { label: "LRE", name: "Livro de Reclamações Eletrónico", href: "https://www.livroreclamacoes.pt/inicio/", logo: "reclamacoes.svg", icon: FileWarning },
      { label: "LEO", name: "Livro de Elogios Online", href: "https://livrodeelogios.com/elogiar-empresa", logo: "elogios.svg", icon: ThumbsUp },
      { label: "RAL", name: "Resolução Alternativa de Litígios", href: "https://www.consumidor.gov.pt/", logo: "dgc.png", icon: Scale },
    ],
  },
] satisfies {
  id: string;
  title: string;
  links: { label: string; name: string; href: string; logo: string; icon: LucideIcon }[];
}[];

export function FooterResources() {
  return (
    <section className="wrap footer-resources" aria-labelledby="rodape-ligacoes-externas">
      <h2 id="rodape-ligacoes-externas" className="footer-heading footer-resources-heading"><Globe2 size={17} aria-hidden="true" /> Ligações externas</h2>
      {groups.map(({ id, title, links }) => (
        <nav key={id} aria-labelledby={id}>
          <h3 id={id}>{title}</h3>
          <ul>
            {links.map(({ label, name, href, logo, icon: Icon }) => (
              <li key={href}>
                <a href={href} target="_blank" rel="noopener noreferrer">
                  <span className="footer-resource-logo">
                    <img src={`/media/logotipos/${logo}`} alt="" loading="lazy" decoding="async" />
                  </span>
                  <span className="footer-resource-label">
                    <span className="footer-icon" aria-hidden="true"><Icon size={15} /></span>
                    <span>{label}</span>
                    <ArrowUpRight size={14} className="footer-external-arrow" aria-hidden="true" />
                  </span>
                  <span className="sr-only"> — {name} (abre num novo separador)</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ))}
    </section>
  );
}
