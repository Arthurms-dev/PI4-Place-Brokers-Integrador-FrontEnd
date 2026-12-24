/** Fundo das escolhas lado a lado, com a marca dourada que desliza até a opção escolhida. `escolhida` = -1: nenhuma ainda. */
export function Escolha({ total, escolhida, className = "", children, ...props }) {
  return (
    <div className={`relative grid rounded-2xl p-1 ${className}`} style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }} {...props}>
      <span aria-hidden="true" className={`sim-marca absolute inset-y-1 left-1 rounded-xl bg-gold ${escolhida < 0 ? "scale-90 opacity-0" : ""}`}
        style={{ width: `calc((100% - 0.5rem) / ${total})`, translate: `${Math.max(0, escolhida) * 100}% 0` }} />
      {children}
    </div>
  );
}
