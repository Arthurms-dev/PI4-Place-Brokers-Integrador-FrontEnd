/** Controle de arrastar com a parte escolhida em dourado. */
export function Faixa({ min, max, value, className = "", ...props }) {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return <input type="range" min={min} max={max} value={value} style={{ "--parte": `${Math.min(100, Math.max(0, pct))}%` }} className={`pb-faixa ${className}`} {...props} />;
}
