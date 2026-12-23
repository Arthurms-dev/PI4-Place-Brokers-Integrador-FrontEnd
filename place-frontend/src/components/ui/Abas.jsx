/** Abas sublinhadas com a contagem ao lado. No celular correm de lado. itens: [id, rótulo, quantidade?] */
export function Abas({ itens, ativo, onEscolher, rotulo }) {
  return (
    <div role="tablist" aria-label={rotulo} className="-mx-4 flex gap-6 overflow-x-auto border-b border-line px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
      {itens.map(([id, nome, n]) => (
        <button key={id || "todos"} type="button" role="tab" aria-selected={ativo === id} onClick={() => onEscolher(id)}
          className={`-mb-px min-h-12 shrink-0 whitespace-nowrap border-b-2 text-[15px] transition-colors ${ativo === id ? "border-gold text-ink" : "border-transparent text-ink-2 hover:text-ink"}`}>
          {nome}{n != null && <span className={`ml-1.5 tabular-nums ${ativo === id ? "text-gold" : "text-ink-3"}`}>{n}</span>}
        </button>
      ))}
    </div>
  );
}
