import { Link } from "react-router-dom";
import { Icon } from "./Icon";

/**
 * Junta os avisos do dia numa caixa só, na ordem de urgência em que os filhos vêm.
 * Filho sem nada a mostrar devolve null; se todos devolverem, aparece "Tudo em dia".
 */
export function PrecisaDeVoce({ children }) {
  return (
    <section aria-labelledby="precisa-de-voce" className="rounded-2xl border border-line bg-card p-4 sm:p-5">
      <h2 id="precisa-de-voce" className="text-lg font-bold tracking-tight">Precisa de você</h2>
      <div className="pb-precisa">{children}</div>
      <p className="pb-tudo-em-dia mt-2 text-[0.9375rem] text-ink-2"><b className="font-semibold text-ok">Tudo em dia.</b> Nada esperando por você agora.</p>
    </section>
  );
}

/** Uma pendência com o botão que leva para onde ela se resolve. */
export function AvisoComLink({ icone, titulo, texto, to, state, acao }) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h2 className="flex items-center gap-2 text-[0.9375rem] font-semibold"><Icon name={icone} className="size-4.5 shrink-0 text-gold" /> {titulo}</h2>
        <p className="mt-0.5 text-sm text-ink-2">{texto}</p>
      </div>
      <Link to={to} state={state} className="inline-flex h-11 items-center rounded-xl bg-gold-gradient px-5 text-sm font-semibold text-[#1a1408] transition hover:brightness-110">{acao}</Link>
    </section>
  );
}
