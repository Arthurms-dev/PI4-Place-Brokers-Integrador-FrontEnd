import { Link } from "react-router-dom";

/** Um número em destaque e os outros em lista, cada um levando para a sua tela. */
export function Numeros({ destaque, linhas }) {
  return (
    <section aria-label="Seus números" className="self-start rounded-3xl bg-card p-6">
      <Link to={destaque.to} className="block hover:text-gold">
        <span className="block text-sm text-ink-2">{destaque.rotulo}</span>
        <strong className="mt-1 block text-[2rem] font-bold leading-tight tracking-tight">{destaque.valor}</strong>
        <span className="block text-sm text-ink-2">{destaque.detalhe}</span>
      </Link>
      <ul className="mt-5 border-t border-line">
        {linhas.map((l) => (
          <li key={l.rotulo} className="border-b border-line-soft last:border-0">
            <Link to={l.to} className="flex min-h-13 items-center justify-between gap-4 text-[15px] text-ink-2 hover:text-ink">
              {l.rotulo} <b className="text-lg font-bold tabular-nums text-ink">{l.valor}</b>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
