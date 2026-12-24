import { cn } from "@/lib/cn";

/** Abas com contagem. No celular correm de lado, numa linha só. itens: [id, rótulo, quantidade?] */
export function Abas({ itens, ativa, onEscolher, rotulo, className = "" }) {
  return (
    <div role="tablist" aria-label={rotulo} className={cn("-mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0", className)}>
      {itens.map(([id, nome, n]) => (
        <button key={id || "todos"} type="button" role="tab" aria-selected={ativa === id} onClick={() => onEscolher(id)}
          className={cn("inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border px-4 text-sm transition-colors", ativa === id ? "border-gold bg-gold/15 text-gold" : "border-line text-ink-2 hover:border-gold/40 hover:text-ink")}>
          {nome}
          {n != null && <span className={cn("min-w-5 rounded-full px-1.5 text-center text-xs font-bold leading-5 tabular-nums", ativa === id ? "bg-gold text-[#1a1408]" : "bg-white/10 text-ink")}>{n}</span>}
        </button>
      ))}
    </div>
  );
}
