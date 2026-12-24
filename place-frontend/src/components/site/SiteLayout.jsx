import { Suspense, useLayoutEffect, useRef } from "react";
import { Outlet, useLocation, useNavigationType } from "react-router-dom";
import { deveVoltarAoTopo } from "@/lib/rolagem";
import { ContatoProvider } from "./ContatoProvider";
import SiteFooter from "./SiteFooter";
import SiteHeader from "./SiteHeader";

// Trocou de página pelo menu ou por um link: abre no topo (o React Router não faz isso sozinho).
function VoltarAoTopo() {
  const { pathname, hash, state } = useLocation();
  const tipo = useNavigationType();
  const anterior = useRef(pathname);
  useLayoutEffect(() => {
    if (deveVoltarAoTopo({ anterior: anterior.current, atual: pathname, tipo, hash, rolar: state?.rolar })) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
    anterior.current = pathname;
  }, [pathname, hash, state, tipo]);
  return null;
}

export default function SiteLayout() {
  return (
    <ContatoProvider>
      <VoltarAoTopo />
      <div className="pb-site min-h-screen bg-page text-ink">
        <SiteHeader />
        {/* Enquanto a página baixa, o topo fica e o fundo já é claro (sem piscar em azul-escuro). */}
        <Suspense fallback={<main role="status" className="pb-claro grid min-h-[80vh] place-items-center bg-page px-6 text-sm text-ink-2">Carregando página…</main>}>
          <Outlet />
        </Suspense>
        <SiteFooter />
      </div>
    </ContatoProvider>
  );
}
