import { Faixa } from "@/components/simulador/Faixa";
import { NumeroVivo } from "@/components/simulador/NumeroVivo";
import { prazoEmAnos } from "@/lib/simulador/texto";

/** O que o cliente paga por mês enquanto a obra anda. `encargos`: um valor por mês; `entradaPorMes`: a entrada dividida, se houver. */
export function AteAsChaves({ encargos, primeiraParcela, linha, meses, pronto, vezes, entradaPorMes, onMeses, onPronto }) {
  const maior = Math.max(...encargos);
  const somado = Math.max(...encargos.map((v, k) => v + (k < vezes ? entradaPorMes : 0)));

  return (
    <section className="rounded-2xl border border-line bg-card p-5 sm:p-7">
      <h2 className="text-xl font-bold tracking-tight">Até as chaves</h2>
      <div className="mt-5 grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div>
          <div className="flex items-center justify-between gap-5">
            <label htmlFor="sim-meses" className="text-[0.9375rem] font-bold">Falta para a entrega</label>
            <output htmlFor="sim-meses" className="text-base font-bold tabular-nums">{meses ? prazoEmAnos(meses) : "Pronto"}</output>
          </div>
          <Faixa id="sim-meses" min={0} max={60} value={meses} onChange={(e) => onMeses(Number(e.target.value))} />
          {meses > 0 && (
            <>
              <div className="mt-4 flex items-center justify-between gap-5">
                <label htmlFor="sim-pronto" className="text-[0.9375rem] font-bold">Obra feita hoje</label>
                <output htmlFor="sim-pronto" className="text-base font-bold tabular-nums">{pronto}%</output>
              </div>
              <Faixa id="sim-pronto" min={0} max={100} step={5} value={pronto} onChange={(e) => onPronto(Number(e.target.value))} />
            </>
          )}
          <p className="mt-1 text-sm text-ink-2">
            {meses
              ? "São juros e TR sobre o que o banco já liberou, com seguro e taxa. Começa pelo terreno, aqui em 10% do financiamento, e sobe com a obra. Não diminui a dívida."
              : "Com o imóvel pronto, o cliente já começa pela primeira parcela."}
          </p>
          {meses > 0 && (
            <p className="mt-2 text-sm text-ink-2">
              {linha === "sbpe" && "Só existe se o cliente assinar com o banco durante a obra. Se assinar na entrega, ele paga até lá só a construtora. "}
              A TR e a medição mudam todo mês: não prometa um valor máximo ao cliente.
            </p>
          )}
        </div>
        {meses > 0 && (
          <div className="flex flex-col justify-center rounded-2xl bg-side px-6 py-5" aria-live="polite">
            <div aria-hidden="true" className="mb-4 flex h-14 items-end gap-px">
              {encargos.map((v, k) => <span key={k} className="flex-1 rounded-t-[2px] bg-gold/80 transition-[height] duration-300" style={{ height: `${(v / maior) * 100}%` }} />)}
            </div>
            <p className="text-sm text-ink-2">Por mês, durante a obra</p>
            <p className="text-2xl font-bold leading-tight tabular-nums tracking-tight">
              <span className="block"><span className="text-base font-normal mr-1.5 tracking-normal text-ink-2">de</span><NumeroVivo valor={encargos[0]} /></span>
              <span className="block"><span className="text-base font-normal mr-1.5 tracking-normal text-ink-2">até</span><NumeroVivo valor={encargos.at(-1)} /></span>
            </p>
            <p className="mt-2 text-sm text-ink-2">No fim da obra, chega a <b className="font-bold tabular-nums text-ink">{Math.round((encargos.at(-1) / primeiraParcela) * 100)}%</b> da primeira parcela.</p>
            {vezes > 1 && entradaPorMes > 0 && (
              <p className="mt-2 text-sm text-ink-2">Com a entrada dividida, o mês mais caro fica em <b className="font-bold tabular-nums text-gold"><NumeroVivo valor={somado} /></b>.</p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
