import { useId, useState } from "react";
import { Icon } from "@/components/ui/Icon";

/** Um assunto do resultado: fechado, mostra só o número que importa; aberto, mostra o resto. */
export function Dobra({ titulo, resumo, children }) {
  const [aberta, setAberta] = useState(false);
  const id = useId();
  return (
    <section>
      <h2>
        <button type="button" onClick={() => setAberta((v) => !v)} aria-expanded={aberta} aria-controls={id}
          className="group flex min-h-18 w-full items-center gap-4 py-3.5 text-left">
          <span className="min-w-0 flex-1 sm:flex sm:items-baseline sm:justify-between sm:gap-6">
            <span className="block text-lg font-bold leading-snug tracking-tight transition-colors group-hover:text-gold">{titulo}</span>
            <span className="block text-[0.9375rem] tabular-nums text-ink-2">{resumo}</span>
          </span>
          <Icon name="chevronDown" className={`size-5 shrink-0 text-gold transition-transform duration-300 ${aberta ? "rotate-180" : ""}`} />
        </button>
      </h2>
      <div id={id} hidden={!aberta} className="animate-fade-in pb-6 pt-2">{children}</div>
    </section>
  );
}
