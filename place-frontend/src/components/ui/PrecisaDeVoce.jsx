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
