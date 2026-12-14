export const legalLinks = [
  { path: "/informacao-legal", label: "Informação legal" },
  { path: "/privacidade", label: "Privacidade" },
  { path: "/politica-de-cookies", label: "Política de cookies" },
  { path: "/condicoes-de-inscricao", label: "Condições de inscrição" },
  { path: "/livre-resolucao", label: "Livre resolução" },
  { path: "/apoio-ao-consumidor", label: "Apoio ao consumidor" },
] as const;

export const legalTitles: Readonly<Record<string, string>> = Object.fromEntries(legalLinks.map(({path,label}) => [path,label]));

export const consumerLinks = {
  complaints: "https://www.livroreclamacoes.pt/inicio/",
  arbitration: "https://cicap.pt/",
  consumer: "https://www.consumidor.gov.pt/",
  residual: "https://www.cniacc.pt/",
  privacy: "https://www.cnpd.pt/",
};
