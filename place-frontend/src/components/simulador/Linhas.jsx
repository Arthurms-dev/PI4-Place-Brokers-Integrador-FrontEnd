import { AVISO_PRO_COTISTA, AVISO_SBPE, LINHAS, porQueNao, reaisInteiros } from "@/lib/simulador/texto";

/** As linhas de crédito lado a lado, com a menor entrada e a primeira parcela de cada uma. */
export function Linhas({ opcoes, linha, onEscolher }) {
  return (
    <section className="rounded-2xl border border-line bg-card p-5 sm:p-7">
      <h2 id="sim-linhas" className="text-xl font-bold tracking-tight">Linha de crédito</h2>
      <ul aria-labelledby="sim-linhas" className="mt-4 grid gap-2.5 lg:grid-cols-3 lg:gap-3">
        {LINHAS.map(({ id, nome }) => {
          const { entra, valores } = opcoes[id];
          const ativa = id === linha;
          return (
            <li key={id}>
              <button type="button" disabled={!entra.ok} aria-pressed={ativa} onClick={() => onEscolher(id)}
                className={`flex h-full min-h-16 w-full items-center justify-between gap-4 rounded-2xl border px-4 py-3 text-left transition-colors duration-300 lg:flex-col lg:items-stretch lg:px-5 lg:py-4 ${ativa ? "border-gold bg-gold/10" : "border-line enabled:hover:border-gold/60"}`}>
                <span className="flex items-center gap-2.5 text-[0.9375rem] font-bold leading-tight">
                  <span aria-hidden="true" className={`size-4 shrink-0 rounded-full border-2 transition-[border-width,border-color] duration-300 ${ativa ? "border-[5px] border-gold" : "border-ink-3"} ${entra.ok ? "" : "opacity-40"}`} />
                  <span className={entra.ok ? "" : "text-ink-2"}>{nome}</span>
                </span>
                {entra.ok && valores.ok ? (
                  <span className="shrink-0 text-right text-sm tabular-nums text-ink-2 lg:text-left">
                    <span className="block">Parcela <b className="font-bold text-ink">{reaisInteiros(valores.parcela)}</b></span>
                    <span className="block">Entrada <b className="font-bold text-ink">{reaisInteiros(valores.entrada)}</b></span>
                  </span>
                ) : (
                  <span className="text-right text-sm text-ink-2 lg:text-left">{porQueNao(entra.ok ? valores : entra)}</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {linha === "pro_cotista" && <p className="mt-4 text-sm text-ink-2">{AVISO_PRO_COTISTA}</p>}
      {linha === "sbpe" && <p className="mt-4 text-sm text-ink-2">{AVISO_SBPE}</p>}
    </section>
  );
}
