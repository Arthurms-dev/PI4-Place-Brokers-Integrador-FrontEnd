import { useState } from "react";
import { CAMPO } from "@/components/admin/equipe/ui";

/** Busca sempre à vista. No celular os outros filtros ficam atrás de "Filtros", para a lista aparecer logo. */
export function BarraDeFiltros({ busca, onBusca, placeholder, ativos = 0, children }) {
  const [aberto, setAberto] = useState(false);
  return (
    <div className="flex flex-wrap gap-2">
      {onBusca && (
        <input type="search" value={busca} onChange={(e) => onBusca(e.target.value)} placeholder={placeholder} aria-label="Buscar"
          className={`${CAMPO} min-w-0 flex-1 basis-40 border-line focus:border-gold lg:basis-72`} />
      )}
      <button type="button" onClick={() => setAberto((v) => !v)} aria-expanded={aberto}
        className={`h-12 rounded-xl border px-4 text-[15px] lg:hidden ${onBusca ? "" : "w-full"} ${ativos ? "border-gold text-gold" : "border-line text-ink-2"}`}>
        Filtros{ativos ? ` (${ativos})` : ""}
      </button>
      <div className={`w-full gap-2 max-lg:grid-cols-2 max-[479px]:grid-cols-1 lg:flex lg:w-auto lg:[&>*]:w-52 ${aberto ? "max-lg:grid" : "max-lg:hidden"}`}>{children}</div>
    </div>
  );
}
