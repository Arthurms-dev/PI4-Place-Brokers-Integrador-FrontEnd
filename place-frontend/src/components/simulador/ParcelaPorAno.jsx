import { useState } from "react";
import { Faixa } from "@/components/simulador/Faixa";
import { NumeroVivo } from "@/components/simulador/NumeroVivo";
import { reais } from "@/lib/simulador/texto";

const SERIES = [
  { id: "amortizacao", rotulo: "Paga o imóvel", cor: "#e9ad5a", valor: (p) => p.amortizacao },
  { id: "juros", rotulo: "Juros", cor: "#b0622f", valor: (p) => p.juros },
  { id: "seguros", rotulo: "Seguros e taxa", cor: "#7a90b5", valor: (p) => p.mip + p.dfi + p.taxaAdministracao },
];

/** A parcela de cada ano do financiamento (a 1ª do ano) e para onde vai o dinheiro. */
export function ParcelaPorAno({ parcelas }) {
  const anos = parcelas.filter((_, i) => i % 12 === 0);
  const [escolhido, setEscolhido] = useState(0);
  const indice = Math.min(escolhido, anos.length - 1);
  const p = anos[indice];
  const maximo = Math.max(...anos.map((a) => a.total));

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <p className="text-sm text-ink-2">Ano {indice + 1}, em {p.vencimento.slice(0, 4)}</p>
          <p className="text-3xl font-bold tabular-nums tracking-tight"><NumeroVivo valor={p.total} duracao={220} /></p>
        </div>
        <dl className="flex flex-wrap gap-x-6 gap-y-2">
          {SERIES.map((s) => (
            <div key={s.id}>
              <dt className="flex items-center gap-2 text-sm text-ink-2"><span className="size-2.5 rounded-[2px]" style={{ background: s.cor }} />{s.rotulo}</dt>
              <dd className="text-sm font-semibold tabular-nums">{reais(s.valor(p))}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-6 flex h-44 items-end sm:h-52" aria-hidden="true">
        {anos.map((a, i) => (
          <div key={a.numero} onMouseEnter={() => setEscolhido(i)} onClick={() => setEscolhido(i)} className="flex h-full flex-1 items-end px-px">
            <div className={`flex w-full flex-col-reverse gap-px overflow-hidden rounded-t-[3px] transition-[height,opacity] duration-500 ${i === indice ? "" : "opacity-75"}`} style={{ height: `${(a.total / maximo) * 100}%`, transitionDelay: `${i * 8}ms` }}>
              {SERIES.map((s) => <span key={s.id} style={{ background: s.cor, height: `${(s.valor(a) / a.total) * 100}%` }} />)}
            </div>
          </div>
        ))}
      </div>
      <Faixa min={0} max={anos.length - 1} value={indice} onChange={(e) => setEscolhido(Number(e.target.value))}
        aria-label="Ano do financiamento" aria-valuetext={`Ano ${indice + 1}: ${reais(p.total)}`} className="mt-2" />
      <div className="flex justify-between text-xs text-ink-3"><span>1º ano</span><span>{anos.length}º ano</span></div>
    </div>
  );
}
