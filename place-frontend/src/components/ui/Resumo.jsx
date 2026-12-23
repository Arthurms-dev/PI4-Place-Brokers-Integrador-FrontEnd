/** Números em linha, sem caixa. itens: [rótulo, valor] */
export function Resumo({ itens, className = "" }) {
  return (
    <dl className={`grid grid-cols-2 gap-x-8 gap-y-5 sm:flex sm:flex-wrap sm:gap-x-12 ${className}`}>
      {itens.map(([rotulo, valor, extra]) => (
        <div key={rotulo} className="flex min-w-0 flex-col">
          <dt className="order-2 text-sm text-ink-2">{rotulo}</dt>
          <dd className="order-1 text-2xl font-bold tabular-nums tracking-tight">{valor}</dd>
          {extra && <dd className="order-3 text-sm text-ink-2">{extra}</dd>}
        </div>
      ))}
    </dl>
  );
}
