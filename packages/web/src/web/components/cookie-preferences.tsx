import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Cookie } from "lucide-react";
import { Link } from "wouter";

export const preferenceKey = "formaronline.cookie-preferences";
export const preferenceDays = 180;
const lifetime = preferenceDays * 24 * 60 * 60 * 1000;
const version = 1;
const CookiePreferencesContext = createContext<() => void>(() => {});
export const useCookiePreferences = () => useContext(CookiePreferencesContext);

function hasPreference() {
  try {
    const raw = localStorage.getItem(preferenceKey);
    if (!raw) return false;
    try {
      const stored = JSON.parse(raw);
      if (stored?.version === version && stored.choice === "essential-only" && Number.isFinite(stored.expiresAt) && stored.expiresAt > Date.now() && stored.expiresAt <= Date.now() + lifetime) return true;
    } catch { /* Descartar registos inválidos. */ }
    localStorage.removeItem(preferenceKey);
  } catch { /* Em navegação restrita vale o estado em memória. */ }
  return false;
}

export function CookiePreferences({ children }: { children: ReactNode }) {
  const [chosen, setChosen] = useState(hasPreference);
  const dialog = useRef<HTMLDialogElement>(null);
  const origin = useRef<HTMLElement | null>(null);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    const sync = (event: StorageEvent) => { if (event.key === preferenceKey || event.key === null) setChosen(hasPreference()); };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  function open() {
    if (!dialog.current || dialog.current.open) return;
    origin.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.current.showModal();
  }
  function close() {
    if (origin.current?.isConnected) origin.current.focus({ preventScroll: true });
    else document.querySelector<HTMLElement>("#conteudo")?.focus({ preventScroll: true });
  }
  function essential(fromDialog: boolean) {
    let saved = false;
    try {
      localStorage.setItem(preferenceKey, JSON.stringify({ version, choice: "essential-only", expiresAt: Date.now() + lifetime }));
      saved = true;
    } catch { /* Não impedir a utilização do sítio. */ }
    setChosen(true);
    setAnnouncement(saved ? "Preferência guardada neste navegador." : "Preferência aplicada nesta visita. O navegador não permitiu guardá-la.");
    if (fromDialog) dialog.current?.close();
    if (!fromDialog) requestAnimationFrame(() => {
      // Don't scroll to the footer after dismissing a non-modal notice.
      document.querySelector<HTMLElement>("#conteudo")?.focus({ preventScroll: true });
    });
  }
  function reset() {
    try { localStorage.removeItem(preferenceKey); }
    catch { setAnnouncement("O navegador não permitiu apagar a preferência. Pode fazê-lo nas definições do navegador."); return; }
    setChosen(false);
    setAnnouncement("Preferência apagada. Continuam a ser usadas apenas tecnologias essenciais.");
    dialog.current?.querySelector<HTMLElement>("[data-cookie-save]")?.focus();
  }
  return <CookiePreferencesContext.Provider value={open}>
    {children}
    <output className="sr-only">{announcement}</output>
    {!chosen && <section className="cookie-notice" aria-labelledby="cookie-notice-title">
      <div className="cookie-notice-heading"><Cookie size={21} aria-hidden="true"/><h2 id="cookie-notice-title">Cookies e privacidade</h2></div>
      <p>Nesta pré-visualização usamos apenas tecnologias essenciais. Pode guardar esta opção no navegador. <Link href="/politica-de-cookies">Política de cookies</Link></p>
      <div className="cookie-actions"><button className="button button-dark" onClick={() => essential(false)}>Manter só os essenciais</button><button className="button button-outline" onClick={open}>Ver preferências</button></div>
    </section>}
    <dialog ref={dialog} className="cookie-dialog" aria-labelledby="cookie-dialog-title" onClose={close}>
      <div className="cookie-notice-heading"><Cookie size={23} aria-hidden="true"/><h2 id="cookie-dialog-title">Preferências de cookies</h2></div>
      <p>As preferências aplicam-se a este navegador. Pode voltar aqui a partir do rodapé.</p>
      <dl className="cookie-options"><dt>Essenciais</dt><dd>Ativos quando necessários. Incluem os cookies de sessão da área reservada de testes e o registo local desta preferência.</dd><dt>Estatísticas, publicidade e conteúdos externos incorporados</dt><dd>Desativados. Não é possível ativá-los nesta pré-visualização.</dd></dl>
      <div className="cookie-actions"><button data-cookie-save autoFocus className="button button-dark" onClick={() => essential(true)}>Manter só os essenciais</button><button className="button button-outline" onClick={() => dialog.current?.close()}>Fechar</button></div>
      {chosen && <button className="cookie-reset" onClick={reset}>Apagar a preferência guardada</button>}
    </dialog>
  </CookiePreferencesContext.Provider>;
}
