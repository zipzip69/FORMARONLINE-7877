import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowUpRight, BookOpen, Search, SlidersHorizontal } from "lucide-react";
import { Link } from "wouter";
import { ButtonLink, PageHeading } from "../components/layout";
import { catalogQuery, courseQuery } from "../queries/public";

type Filters = { category: string; modality: string; durationHours: string; location: string; availability: string };
const defaults: Filters = { category: "", modality: "", durationHours: "", location: "", availability: "" };
const filterLabels: Record<keyof Filters, string> = { category: "Categoria", modality: "Modalidade", durationHours: "Duração", location: "Localização", availability: "Disponibilidade" };
const entries = Object.keys(filterLabels) as (keyof Filters)[];
const display = (key: keyof Filters, value: string | number) => key === "durationHours" ? `${value} h` : key === "availability" ? (value === "open" ? "Aberta" : "Fechada") : value;
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-PT");

export function Catalog({hideHeading=false}:{hideHeading?:boolean}={}) {
  const query = useQuery(catalogQuery);
  const [filters, setFilters] = useState(defaults);
  const [term, setTerm] = useState("");
  const rows = query.data ?? [];
  const matches = rows.filter(row => fold(`${row.title} ${row.summary} ${row.category}`).includes(fold(term.trim())) && entries.every(k => !filters[k] || String(row[k]) === filters[k]));
  return <>{!hideHeading&&<PageHeading slug="Formações" title="Formações" intro="Consulte num único catálogo as ofertas publicadas de formação profissional."/>}
    <section className="wrap content-section catalog-section" aria-label="Catálogo de formação">
      <div className="section-label"><span className="eyebrow"><i/> CATÁLOGO</span>{query.isSuccess && <span>{rows.length} {rows.length === 1 ? "formação publicada" : "formações publicadas"}</span>}</div>
      {query.isPending && <output className="empty-panel">A carregar o catálogo…</output>}
      {query.isError && <div className="empty-panel"><h2>Não foi possível carregar o catálogo.</h2><p role="alert">Tente novamente dentro de momentos.</p><button type="button" className="button button-dark" onClick={() => void query.refetch()} disabled={query.isFetching}>Tentar novamente</button></div>}
      {query.isSuccess && (rows.length === 0 ? <div className="empty-panel"><BookOpen size={28} aria-hidden="true"/><h2>Ainda não há formações publicadas.</h2><p>Se procura uma formação específica, pode colocar-nos uma questão.</p><ButtonLink to="/contactos?assunto=Forma%C3%A7%C3%B5es" variant="blue">Perguntar sobre formações</ButtonLink></div> : <>
        <div className="filter-panel"><label htmlFor="catalog-search"><span><Search size={17} aria-hidden="true"/> Pesquisar formações</span><input id="catalog-search" aria-label="Pesquisar formações" type="search" value={term} onChange={event => setTerm(event.target.value)} placeholder="Nome, categoria ou palavra-chave"/></label>
          <div className="filter-options">{entries.map(key => {
            const values = [...new Set(rows.map(row => row[key]).filter((v): v is string | number => v !== null && v !== ""))].sort((a,b) => key === "durationHours" ? Number(a) - Number(b) : String(a).localeCompare(String(b), "pt-PT"));
            return values.length > 0 && <label key={key}><span>{filterLabels[key]}</span><select value={filters[key]} onChange={event => setFilters({ ...filters, [key]: event.target.value })}><option value="">Todas</option>{values.map(value => <option value={value} key={value}>{display(key, value)}</option>)}</select></label>;
          })}</div>
        </div>
        <output className="result-label"><SlidersHorizontal size={17} aria-hidden="true"/> {matches.length} {matches.length === 1 ? "resultado" : "resultados"}</output>
        <div className="course-grid">{matches.map(row => <Link href={`/formacoes/${row.slug}`} className="course-card" key={row.slug}><span className="eyebrow">{row.category}</span><h2>{row.title}</h2><p>{row.summary}</p><span className="text-link">Consultar ficha <ArrowUpRight size={16} aria-hidden="true"/></span></Link>)}</div>
        {!matches.length && <div className="empty-panel"><h2>Nenhum resultado para esta pesquisa.</h2><button className="button button-dark" onClick={() => {setFilters(defaults); setTerm("");}}>Limpar pesquisa e filtros</button></div>}
      </>)}
    </section></>;
}

export function Course({ slug }: { slug: string }) {
  const query = useQuery(courseQuery(slug));
  const row = query.data;
  const missing = ["NOT_FOUND", "BAD_REQUEST", "INPUT_VALIDATION_FAILED"].includes((query.error as { code?: string } | null)?.code ?? "");
  return <><PageHeading slug="Ficha de formação" title={row?.title ?? "Ficha de formação"} intro={row?.summary ?? "Consulte os detalhes das formações publicadas."}/>
    <section className="wrap content-section">
      <Link className="text-link back-link" href="/formacoes"><ArrowLeft size={17} aria-hidden="true"/> Voltar ao catálogo</Link>
      {query.isPending && <output>A carregar a ficha…</output>}
      {query.isError && <div className="empty-panel"><h2>{missing ? "Esta formação não está disponível." : "Não foi possível carregar a ficha."}</h2>{!missing && <button className="button button-dark" onClick={() => void query.refetch()}>Tentar novamente</button>}</div>}
      {row && <div className="detail-grid"><article><span className="eyebrow"><i/> SOBRE A FORMAÇÃO</span><h2>Descrição</h2><p className="preserve-lines">{row.description}</p><ButtonLink to="/contactos?assunto=Forma%C3%A7%C3%B5es" variant="blue">Pedir informações</ButtonLink></article><dl className="detail-meta">{entries.map(key => row[key] !== null && row[key] !== "" && <div key={key}><dt>{filterLabels[key]}</dt><dd>{display(key, row[key])}</dd></div>)}</dl></div>}
    </section></>;
}
