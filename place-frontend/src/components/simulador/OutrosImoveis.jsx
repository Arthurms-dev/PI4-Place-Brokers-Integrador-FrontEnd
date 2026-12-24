import { useMemo, useState } from "react";
import { FotoImovel } from "@/components/ui/FotoImovel";
import { Icon } from "@/components/ui/Icon";
import { imoveisQueCabem } from "@/lib/simulador/calculo";
import { reaisInteiros } from "@/lib/simulador/texto";

const MOSTRAR = 3;

/** O que mais este cliente consegue comprar na Place, com a menor entrada possível em cada um. */
export function OutrosImoveis({ dados, empreendimentos, sistema, parcelaMaxima, onEscolher }) {
  const [todos, setTodos] = useState(false);
  const cabem = useMemo(() => imoveisQueCabem({ ...dados, parcelaMaxima }, empreendimentos, sistema), [dados, empreendimentos, sistema, parcelaMaxima]);
  if (!cabem.length) return null;

  return (
    <section aria-labelledby="sim-outros" className="rounded-2xl border border-line bg-card p-5 sm:p-7">
      <h2 id="sim-outros" className="text-xl font-bold tracking-tight">{dados.empreendimentoId ? "Também cabe para este cliente" : "Cabe para este cliente"}</h2>
      <p className="mt-1 text-sm text-ink-2">
        {cabem.length === 1 ? "1 imóvel da Place" : `${cabem.length} imóveis da Place`}, da menor entrada para a maior, pelo preço da unidade mais barata.
      </p>
      <ul className="mt-3 divide-y divide-line-soft">
        {(todos ? cabem : cabem.slice(0, MOSTRAR)).map(({ empreendimento: e, entrada, parcela }) => (
          <li key={e.id}>
            <button type="button" onClick={() => onEscolher(e)} className="group flex w-full items-center gap-3.5 py-3.5 text-left">
              <FotoImovel src={e.capa_miniatura_url || e.capa_url} className="size-16 sm:w-24" />
              <span className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-6">
                <span className="block min-w-0 flex-1">
                  <span className="block truncate text-[0.9375rem] font-bold group-hover:text-gold sm:text-base">{e.nome}</span>
                  <span className="block text-sm text-ink-2">{e.cidade}<span className="max-sm:hidden">, {reaisInteiros(e.preco_min)}</span></span>
                </span>
                <span className="mt-0.5 block text-sm tabular-nums text-ink-2 sm:mt-0 sm:text-right">
                  <span className="block">Entrada <b className="font-bold text-ink">{reaisInteiros(entrada)}</b></span>
                  <span className="block">Parcela <b className="font-bold text-ink">{reaisInteiros(parcela)}</b></span>
                </span>
              </span>
              <Icon name="chevronRight" className="size-5 shrink-0 text-ink-3 transition-transform group-hover:translate-x-1 group-hover:text-gold" />
            </button>
          </li>
        ))}
      </ul>
      {cabem.length > MOSTRAR && (
        <button type="button" onClick={() => setTodos((v) => !v)} aria-expanded={todos} className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-gold hover:underline">
          {todos ? "Mostrar menos" : `Ver os ${cabem.length}`}
        </button>
      )}
    </section>
  );
}
