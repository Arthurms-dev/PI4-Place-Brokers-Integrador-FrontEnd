import { useEffect, useState } from "react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { Footer } from "./Footer";
import { BarraInferior } from "./BarraInferior";

export function AdminShell({ user, children, items, home, promo, atalhos }) {
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    if (!menuOpen) return undefined;
    const aoTeclar = (event) => { if (event.key === "Escape") setMenuOpen(false); };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [menuOpen]);

  return (
    <div className="pb-workspace min-h-screen lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      <a href="#painel-conteudo" className="pb-skip-link">Pular para o conteúdo</a>
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} items={items} home={home} promo={promo} />

      <div className="flex min-w-0 flex-col pb-shell-content">
        <Topbar user={user} home={home} items={items} />
        <main id="painel-conteudo" className="pb-main flex min-w-0 flex-1 flex-col gap-6 px-4 pb-12 pt-7 sm:px-6 lg:px-8 lg:pt-9 xl:px-10">{children}</main>
        <Footer />
        <div className="pb-barra-espaco lg:hidden" aria-hidden="true" />
      </div>
      {/* Cargo com até 3 telas: elas já cabem na barra, sem o botão "Menu". */}
      <BarraInferior atalhos={atalhos ?? items} menuOpen={menuOpen} onMenuToggle={atalhos && (() => setMenuOpen((v) => !v))} />
    </div>
  );
}
