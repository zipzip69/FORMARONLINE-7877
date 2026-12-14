import { lazy, Suspense } from "react";
import { Route, Switch } from "wouter";
import { AgentFeedback, RunableBadge } from "@runablehq/website-runtime";
import { Provider } from "./components/provider";
import { CmsPublished } from "./components/cms-view";
import { Shell } from "./components/layout";
import Home from "./pages/index";
import { Catalog, Course } from "./pages/catalog";
const Contact = lazy(() => import("./pages/contact"));
const Portal = lazy(() => import("./pages/portal"));
import { Company, Consulting, Preparation, NotFound } from "./pages/editorial";
import { Legal, Privacy, Cookies, Terms, Withdrawal, Consumer } from "./pages/legal";
import { CookiePreferences } from "./components/cookie-preferences";

function PublicSite() {
  return <Shell><Suspense fallback={<output className="wrap content-section loading-page">A carregar…</output>}><CmsPublished supplements={{"/formacoes":<Catalog hideHeading/>,"/contactos":<Contact hideHeading/>}}><Switch>
    <Route path="/" component={Home}/>
    <Route path="/empresa" component={Company}/>
    <Route path="/formacoes"><Catalog/></Route>
    <Route path="/formacoes/:slug">{params => <Course slug={params.slug}/>}</Route>
    <Route path="/consultoria" component={Consulting}/>
    <Route path="/testes-de-preparacao" component={Preparation}/>
    <Route path="/contactos"><Contact/></Route>
    <Route path="/area-reservada" component={Portal}/>
    <Route path="/administracao" component={Portal}/>
    <Route path="/formandos" component={Portal}/>
    <Route path="/formadores" component={Portal}/>
    <Route path="/privacidade" component={Privacy}/>
    <Route path="/informacao-legal" component={Legal}/>
    <Route path="/politica-de-cookies" component={Cookies}/>
    <Route path="/condicoes-de-inscricao" component={Terms}/>
    <Route path="/livre-resolucao" component={Withdrawal}/>
    <Route path="/apoio-ao-consumidor" component={Consumer}/>
    <Route component={NotFound}/>
  </Switch></CmsPublished></Suspense></Shell>;
}

export default function App() {
  return <Provider><CookiePreferences><PublicSite/></CookiePreferences>
    {import.meta.env.DEV && <AgentFeedback/>}
    <RunableBadge/>
  </Provider>;
}
