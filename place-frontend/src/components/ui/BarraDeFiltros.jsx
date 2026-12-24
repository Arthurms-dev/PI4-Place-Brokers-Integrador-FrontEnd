import { useState } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "./Icon";

/**
 * Busca sempre à vista. No celular os outros filtros ficam atrás do botão "Filtros", para a lista aparecer logo.
 * `ativos`: quantos filtros estão em uso (aparece no botão).
 */
export function BarraDeFiltros({ busca, onBusca, placeholder = "Buscar", ativos = 0, children, fim = null }) {
  const [aberto, setAberto] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-2">
      {onBusca && (
        <label className="pb-search flex h-12 min-w-0 flex-1 basis-44 items-center gap-2.5 rounded-xl border border-line bg-card-2 px-3.5 text-ink-3 focus-within:border-gold/60 lg:basis-72">
          <Icon name="search" className="size-4 shrink-0" />
          <input type="search" value={busca} onChange={(e) => onBusca(e.target.value)} placeholder={placeholder} aria-label="Buscar"
            className="w-full min-w-0 bg-transparent text-base text-ink outline-none placeholder:text-ink-3 sm:text-sm" />
        </label>
      )}
      <button type="button" onClick={() => setAberto((v) => !v)} aria-expanded={aberto}
        className={cn("inline-flex h-12 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold lg:hidden", !onBusca && "flex-1", ativos ? "border-gold bg-gold/10 text-gold" : "border-line text-ink-2")}>
        <Icon name="filter" className="size-4" /> Filtros{ativos ? ` (${ativos})` : ""}
      </button>
      <div className={cn("w-full gap-2 max-lg:grid-cols-2 max-[479px]:grid-cols-1 lg:flex lg:w-auto lg:[&>select]:w-48", aberto ? "animate-fade-in max-lg:grid" : "max-lg:hidden")}>{children}</div>
      {fim}
    </div>
  );
}

/** Classe dos <select> dentro da barra. */
export const FILTRO = "h-12 w-full rounded-xl border border-line bg-card-2 px-3.5 text-sm text-ink outline-none transition-colors focus:border-gold scheme-dark";
