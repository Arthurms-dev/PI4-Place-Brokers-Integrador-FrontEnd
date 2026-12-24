import { useMemo, useState } from "react";
import { CampoMoeda } from "@/components/simulador/CampoMoeda";
import { CenaRecife } from "@/components/simulador/CenaRecife";
import { Faixa } from "@/components/simulador/Faixa";
import { ParcelaPorAno } from "@/components/simulador/ParcelaPorAno";
import { PredioDoValor } from "@/components/simulador/PredioDoValor";
import { Icon } from "@/components/ui/Icon";
import { simular } from "@/lib/simulador/calculo";
import { avaliarMorarBem } from "@/lib/simulador/morarBem";
import { AVISO, AVISO_MORAR_BEM, composicao, dataBR, explicar, porcento, prazoEmAnos, reais } from "@/lib/simulador/texto";

const CARTAO = "rounded-2xl border border-line bg-card p-5 sm:p-7";
const BOTAO = "inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-line px-5 text-sm text-ink-2 transition-colors hover:border-gold hover:text-ink";

function Linha({ rotulo, children }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-line-soft py-3 last:border-0">
      <dt className="text-sm text-ink-2">{rotulo}</dt>
      <dd className="text-right text-sm font-medium tabular-nums">{children}</dd>
    </div>
  );
}

function Parcelas({ parcelas }) {
  const [lista, setLista] = useState(false);
  return (
    <section className={CARTAO}>
      <h2 className="text-xl font-bold tracking-tight">Como a parcela anda até o fim</h2>
      <div className="mt-5"><ParcelaPorAno parcelas={parcelas} /></div>
      <p className="mt-4 text-sm text-ink-2">Aqui o seguro segue a idade em cada vencimento. Por isso a primeira parcela pode ter centavos de diferença do resumo.</p>
      <button type="button" onClick={() => setLista((v) => !v)} aria-expanded={lista} className="mt-5 inline-flex min-h-11 items-center gap-1.5 text-sm text-ink-2 underline decoration-line underline-offset-4 hover:text-ink">
        {lista ? "Esconder a lista" : `Ver as ${parcelas.length} parcelas em lista`}
      </button>
      {lista && (
        <>
          <div className="max-h-[32rem] overflow-auto" tabIndex={0}>
            <table className="w-full text-right text-sm">
              <thead className="sticky top-0 bg-card text-ink-3">
                <tr>
                  <th className="py-2.5 pr-3 text-left">Nº</th>
                  <th className="px-3 text-left">Vencimento</th>
                  <th className="px-3 max-sm:hidden">Amortização</th>
                  <th className="px-3 max-sm:hidden">Juros</th>
                  <th className="px-3 max-sm:hidden">Seguros e taxa</th>
                  <th className="px-3">Parcela</th>
                  <th className="pl-3">Saldo</th>
                </tr>
              </thead>
              <tbody>
                {parcelas.map((p) => (
                  <tr key={p.numero} className="border-t border-line-soft">
                    <td className="py-2.5 pr-3 text-left text-ink-3">{p.numero}</td>
                    <td className="px-3 text-left text-ink-2">{dataBR(p.vencimento)}</td>
                    <td className="px-3 text-ink-2 max-sm:hidden">{reais(p.amortizacao)}</td>
                    <td className="px-3 text-ink-2 max-sm:hidden">{reais(p.juros)}</td>
                    <td className="px-3 text-ink-2 max-sm:hidden">{reais(p.mip + p.dfi + p.taxaAdministracao)}</td>
                    <td className="px-3 font-semibold">{reais(p.total)}</td>
                    <td className="pl-3 text-ink-2">{reais(p.saldo)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

/** Um ajuste: nome, valor grande e o controle embaixo. */
function Ajuste({ rotulo, htmlFor, valor, children }) {
  return (
    <div className="min-w-0">
      <div className="flex min-h-12 items-center justify-between gap-3">
        <label htmlFor={htmlFor} className="text-sm text-ink-2">{rotulo}</label>
        {valor}
      </div>
      {children}
    </div>
  );
}

const SEGMENTO = "grid gap-1 rounded-2xl p-1";
const opcao = (ativa) => `min-h-12 rounded-xl px-3 py-1.5 text-sm leading-tight transition-colors ${ativa ? "bg-gold text-[#1a1408]" : "text-[#dfe7f4] hover:text-white"}`;

export function Resultado({ dados, empreendimento, onEditar, onNova }) {
  const [ajuste, setAjuste] = useState({ sistema: "SAC", prazo: null, entrada: null, parcelaMaxima: null });
  const [seguroId, setSeguroId] = useState(null);
  const [comMorarBem, setComMorarBem] = useState(false);
  const [baixando, setBaixando] = useState(false);
  const [erroPdf, setErroPdf] = useState("");
  const ajustar = (mudanca) => setAjuste((a) => ({ ...a, ...mudanca }));

  // `minimo`: a menor entrada possível com o prazo, o sistema e a parcela escolhidos.
  const inicial = useMemo(() => simular(dados), [dados]);
  const minimo = useMemo(() => simular({ ...dados, ...ajuste, entrada: 0 }), [dados, ajuste]);
  const r = useMemo(() => (ajuste.entrada > minimo.entrada ? simular({ ...dados, ...ajuste }) : minimo), [dados, ajuste, minimo]);

  const botaoPdf = r.ok && (
    <button type="button" onClick={baixar} disabled={baixando} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gold-gradient px-6 text-sm font-bold text-[#1a1408] transition hover:brightness-110 disabled:opacity-60 max-sm:w-full">
      <Icon name="download" className="size-4.5" /> {baixando ? "Gerando PDF..." : "Baixar resultado"}
    </button>
  );
  const acoes = (
    <div className="flex flex-wrap gap-3">
      <button type="button" onClick={onEditar} className={BOTAO}>Editar respostas</button>
      <button type="button" onClick={onNova} className={BOTAO}><Icon name="refresh" className="size-4" /> Nova simulação</button>
    </div>
  );

  if (!inicial.ok) {
    return (
      <div className={`${CARTAO} space-y-5`}>
        <div>
          <h2 className="text-lg font-semibold">Não dá para simular este caso</h2>
          <p className="mt-2 max-w-prose text-sm text-ink-2">{explicar(inicial)}</p>
        </div>
        {acoes}
      </div>
    );
  }

  const seguros = r.ok ? r.seguros : [];
  // Sem escolha, fica o de menor parcela.
  const seguro = seguros.find((s) => s.id === seguroId) ?? [...seguros].sort((a, b) => a.primeiraParcela - b.primeiraParcela)[0];
  const morarBem = avaliarMorarBem(dados);
  const valorMorarBem = comMorarBem ? morarBem.valor : 0;
  const prazo = ajuste.prazo ?? inicial.prazoMaximo;
  const entradaMaxima = dados.valorImovel - inicial.subsidio;

  async function baixar() {
    setErroPdf("");
    setBaixando(true);
    try {
      const { baixarPdf } = await import("@/lib/simulador/pdf");
      await baixarPdf({ resultado: r, seguro, morarBem: valorMorarBem, cidade: dados.cidade, empreendimento });
    } catch {
      setErroPdf("Não deu para gerar o PDF. Tente de novo.");
    } finally {
      setBaixando(false);
    }
  }

  return (
    <div className="space-y-5">
      {!inicial.regrasConferidas && (
        <p role="alert" className="rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-sm text-ink">
          As taxas e os tetos deste simulador foram conferidos até 31/12/2026. Confira na Caixa antes de passar valores ao cliente.
        </p>
      )}

      <section className="relative overflow-hidden rounded-3xl border border-line">
        <CenaRecife calma className="absolute inset-0 size-full" />
        <div className="absolute inset-0 bg-linear-to-b from-[#081730]/70 via-[#081730]/45 to-[#081730]/55 lg:bg-linear-to-r lg:from-[#081730]/85 lg:via-[#081730]/30 lg:to-[#081730]/65" />
        <div className="relative flex flex-col gap-8 px-5 pt-6 sm:px-9 lg:flex-row lg:items-end lg:justify-between lg:pt-9">
          <div className="lg:self-start lg:pb-16">
            <p className="text-sm text-[#dfe7f4]">{empreendimento ?? "Imóvel do cliente"}, {dados.cidade}</p>
            {r.ok ? (
              <>
                <p className="mt-6 text-[0.9375rem] font-semibold text-white">Primeira parcela</p>
                <p aria-live="polite" className="text-[clamp(2.75rem,12.5vw,3.4rem)] font-extrabold leading-[1.1] tracking-[-0.045em] tabular-nums text-white lg:text-[4.75rem]">{reais(seguro.primeiraParcela)}</p>
                <p className="mt-2 text-[0.9375rem] text-[#dfe7f4]">
                  A última é de <b className="font-bold text-white">{reais(seguro.ultimaParcela)}</b>, em {prazoEmAnos(r.prazo)}
                </p>
              </>
            ) : (
              <p role="alert" className="mt-6 max-w-sm text-lg font-semibold text-white">{explicar(r)}</p>
            )}
            <div className={`${SEGMENTO} mt-6 max-w-sm grid-cols-2 bg-[#081730]/75`} role="group" aria-label="Tipo de parcela">
              {[["SAC", "Parcela diminui", "SAC"], ["PRICE", "Prestação fixa", "Price"]].map(([id, rotulo, nome]) => (
                <button key={id} type="button" onClick={() => ajustar({ sistema: id })} aria-pressed={ajuste.sistema === id} className={opcao(ajuste.sistema === id)}>
                  <span className="block font-bold">{rotulo}</span>
                  <span className="block text-xs font-normal">Tabela {nome}</span>
                </button>
              ))}
            </div>
          </div>
          {r.ok && (
            <div className="mx-auto pb-[1.1rem] lg:mx-0">
              <PredioDoValor partes={composicao(r, valorMorarBem)} total={r.valorImovel} />
            </div>
          )}
        </div>
      </section>

      <section className={`${CARTAO} relative`}>
        {/* Fica presa no topo enquanto o corretor mexe: dá para ver a parcela mudar sem rolar a tela. */}
        <div className="sticky top-[68px] z-[5] -mx-5 -mt-5 mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 rounded-t-2xl border-b border-line bg-[#10264a] px-5 py-3.5 sm:-mx-7 sm:-mt-7 sm:px-7 lg:top-[76px]">
          <h2 className="text-lg font-bold tracking-tight sm:text-xl">Ajuste com o cliente</h2>
          {r.ok && <p className="text-sm text-ink-2">1ª parcela <b className="ml-1 text-lg font-bold tabular-nums tracking-tight text-gold sm:text-xl">{reais(seguro.primeiraParcela)}</b></p>}
        </div>
        <div className="mt-4 grid gap-x-10 gap-y-6 lg:grid-cols-2">
          <Ajuste rotulo="Entrada" htmlFor="sim-entrada"
            valor={<CampoMoeda id="sim-entrada" valor={ajuste.entrada ?? (r.ok ? r.entrada : null)} onChange={(v) => ajustar({ entrada: v })} className="max-w-48 border-line text-right font-bold focus:border-gold" />}>
            {minimo.ok && (
              <>
                <Faixa aria-label="Ajustar a entrada" min={Math.ceil(minimo.entrada)} max={Math.floor(entradaMaxima)} step="100"
                  value={r.ok ? r.entrada : entradaMaxima} onChange={(e) => ajustar({ entrada: Number(e.target.value) })} className="mt-2" />
                <p className="text-sm text-ink-2">
                  {ajuste.entrada != null && ajuste.entrada < minimo.entrada ? "Não dá para baixar mais: a" : "A"} menor entrada possível é {reais(minimo.entrada)}.
                </p>
              </>
            )}
          </Ajuste>

          <Ajuste rotulo="Prazo" htmlFor="sim-prazo" valor={<output htmlFor="sim-prazo" className="text-base font-bold tabular-nums">{prazo} meses</output>}>
            <Faixa id="sim-prazo" min={Math.min(60, inicial.prazoMaximo)} max={inicial.prazoMaximo} value={prazo}
              onChange={(e) => ajustar({ prazo: Number(e.target.value) })} className="mt-2" />
            <p className="text-sm text-ink-2">{prazoEmAnos(prazo)}. O máximo para este cliente é {inicial.prazoMaximo} meses.</p>
          </Ajuste>

          <Ajuste rotulo="Parcela máxima que o cliente quer pagar" htmlFor="sim-parcela"
            valor={<CampoMoeda id="sim-parcela" valor={ajuste.parcelaMaxima} onChange={(v) => ajustar({ parcelaMaxima: v })} placeholder="Sem limite" className="max-w-48 border-line text-right font-bold focus:border-gold" />}>
            <p className="text-sm text-ink-2">Pela renda, a parcela vai até {reais(dados.renda * 0.3)}.</p>
          </Ajuste>

          {r.ok && (
            <fieldset>
              <legend className="mb-2 text-sm text-ink-2">Seguro obrigatório, com a primeira parcela de cada um</legend>
              <div className={`${SEGMENTO} grid-cols-3 border border-line bg-side`}>
                {seguros.map((s) => (
                  <button key={s.id} type="button" onClick={() => setSeguroId(s.id)} aria-pressed={s.id === seguro.id} className={opcao(s.id === seguro.id)}>
                    <span className="block text-xs font-normal">{s.rotulo}</span>
                    <span className="block font-bold tabular-nums">{reais(s.primeiraParcela)}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          )}
        </div>

        {r.ok && morarBem.atende && (
          <label className="mt-7 flex cursor-pointer items-center justify-between gap-5 rounded-2xl bg-side px-5 py-4 has-focus-visible:outline-2 has-focus-visible:outline-gold">
            <span>
              <span className="block text-[0.9375rem] font-bold">Aplicar Morar Bem: {reais(morarBem.valor)} na entrada</span>
              <span className="mt-0.5 block text-sm text-ink-2">{AVISO_MORAR_BEM}</span>
            </span>
            <input type="checkbox" checked={comMorarBem} onChange={(e) => setComMorarBem(e.target.checked)} className="peer sr-only" />
            <span aria-hidden="true" className="relative h-7 w-12 shrink-0 rounded-full bg-line transition-colors after:absolute after:left-1 after:top-1 after:size-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-[#25b37c] peer-checked:after:translate-x-5" />
          </label>
        )}
      </section>

      {r.ok && <Parcelas parcelas={seguro.parcelas} />}

      {r.ok && (
        <section className={CARTAO}>
          <h2 className="text-xl font-bold tracking-tight">Condições do financiamento</h2>
          <dl className="mt-2 grid sm:grid-cols-2 sm:gap-x-10">
            <Linha rotulo="Juros nominais">{porcento(r.jurosNominais)} ao ano</Linha>
            <Linha rotulo="Juros efetivos">{porcento(r.jurosEfetivos)} ao ano</Linha>
            <Linha rotulo="Cota máxima">{porcento(r.cota * 100)}</Linha>
            <Linha rotulo="Prazo máximo do cliente">{r.prazoMaximo} meses</Linha>
            <Linha rotulo="Custo total com tudo (CET)">{porcento(seguro.cet)} ao ano</Linha>
            <Linha rotulo="Custo dos seguros (CESH)">{porcento(seguro.cesh)}</Linha>
            <Linha rotulo="Soma das parcelas">{reais(seguro.total)}</Linha>
            <Linha rotulo="Correção do saldo">TR, não incluída nas parcelas</Linha>
          </dl>
        </section>
      )}

      <p className="text-sm font-medium text-ink">{AVISO}</p>
      {erroPdf && <p role="alert" className="text-sm text-danger">{erroPdf}</p>}
      <div className="flex flex-wrap gap-3">
        {botaoPdf}
        {acoes}
      </div>
    </div>
  );
}
