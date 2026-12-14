import { useEffect, useRef } from "react";
import { ArrowDown, ArrowUpRight, BookOpen, ClipboardCheck, Compass, Mail, Mountain } from "lucide-react";
import { Link } from "wouter";
import { ButtonLink } from "../components/layout";

const areas = [
  { label: "Formações", copy: "Consulte as ofertas publicadas e descubra as condições de cada formação.", href: "/formacoes", icon: BookOpen, action: "Ver catálogo", theme: "mint" },
  { label: "Consultoria", copy: "Apoio à decisão em estratégia, gestão de crise e gestão de riscos.", href: "/consultoria", icon: Compass, action: "Ver áreas", theme: "ice" },
  { label: "Testes de preparação", copy: "Consulte a disponibilidade de recursos para preparar a sua avaliação.", href: "/testes-de-preparacao", icon: ClipboardCheck, action: "Ver disponibilidade", theme: "lime" },
] as const;

function useLandscape() {
  const scene = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = scene.current;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!el || !("IntersectionObserver" in window)) return;
    let frame = 0;
    let visible = false;
    const update = () => {
      cancelAnimationFrame(frame);
      if (preference.matches) { el.style.removeProperty("--scene-shift"); return; }
      if (visible && !document.hidden) frame = requestAnimationFrame(() => {
        el.style.setProperty("--scene-shift", `${Math.min(62, Math.max(0, -el.getBoundingClientRect().top) * .15)}px`);
      });
    };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
    observer.observe(el);
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    preference.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect(); cancelAnimationFrame(frame);
      removeEventListener("scroll", update); removeEventListener("resize", update);
      preference.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return scene;
}

export default function Home() {
  const scene = useLandscape();
  return <>
    <section className="landscape wrap" ref={scene} aria-labelledby="titulo-inicio">
      <div className="landscape-picture" aria-hidden="true"/>
      <div className="landscape-light" aria-hidden="true"/>
      <div className="landscape-body">
        <p className="hero-chip"><span/> Formação profissional e consultoria</p>
        <h1 id="titulo-inicio">Prepare o seu<br className="hero-break"/> <em>próximo passo.</em></h1>
        <p className="landscape-intro">Formação para desenvolver competências. Consultoria para apoiar decisões.</p>
        <div className="landscape-actions"><ButtonLink to="/formacoes" variant="light">Explorar formações</ButtonLink><a href="#areas" className="glass-link">Conhecer as áreas <ArrowDown size={17} aria-hidden="true"/></a></div>
      </div>
      <div className="scene-caption" aria-hidden="true"><span className="scene-icon"><Mountain size={21}/></span><span><strong>FORMARONLINE</strong><small>Formação e consultoria</small></span></div>
    </section>
    <section id="areas" className="wrap areas home-areas" aria-labelledby="areas-titulo">
      <div className="section-intro"><div><span className="eyebrow"><i/> ÁREAS DE ATUAÇÃO</span><h2 id="areas-titulo">O que fazemos</h2></div><p>Da formação profissional à gestão de riscos, escolha a área que corresponde ao que procura.</p></div>
      <div className="bento-grid">{areas.map(({ label, copy, href, icon: Icon, action, theme }, i) => <Link className={`bento-card bento-${theme}`} href={href} key={href}>
        <div className="bento-top"><span className="bento-index" aria-hidden="true">0{i + 1}</span><span className="bento-arrow"><ArrowUpRight size={22} aria-hidden="true"/></span></div>
        <div className="bento-art" aria-hidden="true"><div className="art-orbit"/><div className="app-tile"><Icon strokeWidth={1.55}/></div></div>
        <div className="bento-copy"><h3>{label}</h3><p>{copy}</p><span className="bento-action">{action} <ArrowUpRight size={16} aria-hidden="true"/></span></div>
      </Link>)}</div>
    </section>
    <section className="wrap home-contact"><div className="home-mail"><Mail aria-hidden="true" size={27}/></div><div><h2>Vamos conversar.</h2><p>Coloque uma questão sobre formação, consultoria ou preparação.</p></div><ButtonLink to="/contactos">Ir para contactos</ButtonLink></section>
  </>;
}
