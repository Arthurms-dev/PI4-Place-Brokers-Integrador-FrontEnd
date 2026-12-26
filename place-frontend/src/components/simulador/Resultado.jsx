import { useMemo, useState } from "react";
import { CampoMoeda } from "@/components/simulador/CampoMoeda";
import { CampoPorcento } from "@/components/simulador/CampoPorcento";
import { CenaRecife } from "@/components/simulador/CenaRecife";
import { Dobra } from "@/components/simulador/Dobra";
import { Escolha } from "@/components/simulador/Escolha";
import { Faixa } from "@/components/simulador/Faixa";
import { Linhas } from "@/components/simulador/Linhas";
import { NumeroVivo } from "@/components/simulador/NumeroVivo";
import { OutrosImoveis } from "@/components/simulador/OutrosImoveis";
import { ParcelaPorAno } from "@/components/simulador/ParcelaPorAno";
import { PredioDoValor } from "@/components/simulador/PredioDoValor";
import { Icon } from "@/components/ui/Icon";
import { hojeISO, rendaNecessaria, simular } from "@/lib/simulador/calculo";
import { construtoraCostumaPagar, custoDaDocumentacao } from "@/lib/simulador/documentacao";
import { avaliarMorarBem } from "@/lib/simulador/morarBem";
import { regrasEm } from "@/lib/simulador/regras";
import { AVISO_MORAR_BEM, avisoDaLinha, avisosDasRegras, composicao, dataBR, explicar, LINHAS, nomeDaLinha, porcento, prazoEmAnos, reais, reaisInteiros } from "@/lib/simulador/texto";

const CARTAO = "rounded-2xl border border-line bg-card p-5 sm:p-7";
const BOTAO = "inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-line px-5 text-sm text-ink-2 transition-colors hover:border-gold hover:text-ink";
const BOTAO_OURO = "inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gold-gradient px-6 text-sm font-bold text-[#1a1408] transition hover:brightness-110 disabled:opacity-60 max-sm:w-full";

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
    <div>
      <ParcelaPorAno parcelas={parcelas} />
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
    </div>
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

const SISTEMAS = [["SAC", "Parcela diminui", "SAC"], ["PRICE", "Prestação fixa", "Price"]];
const opcao = (ativa) => `relative min-h-12 rounded-xl px-3 py-1.5 text-sm leading-tight transition-colors duration-300 ${ativa ? "text-[#1a1408]" : "text-[#dfe7f4] hover:text-white"}`;
// Só no celular: lá a janela de compartilhar leva o PDF direto para o WhatsApp.
const podeEnviar = () => Boolean(window.matchMedia?.("(pointer: coarse)")?.matches
  && navigator.canShare?.({ files: [new File([""], "a.pdf", { type: "application/pdf" })] }));

/** ITBI e cartório. Sem escolha do corretor, vem marcado quem costuma pagar. */
function Documentacao({ custo, cidade, construtoraPaga, onQuemPaga, valor, onValor, dica }) {
  return (
    <div className="py-4">
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
        <div>
          <h3 className="text-[0.9375rem] font-bold">Documentação</h3>
          <p className="mt-0.5 text-sm text-ink-2">ITBI e cartório, uma vez só. Quem paga?</p>
        </div>
        <Escolha total={2} escolhida={construtoraPaga ? 0 : 1} role="group" aria-label="Quem paga a documentação" className="w-full border border-line bg-side sm:w-72">
          {[[true, "Construtora"], [false, "Comprador"]].map(([quem, rotulo]) => (
            <button key={rotulo} type="button" aria-pressed={construtoraPaga === quem} onClick={() => onQuemPaga(quem)} className={`${opcao(construtoraPaga === quem)} font-bold`}>{rotulo}</button>
          ))}
        </Escolha>
      </div>
      {!construtoraPaga && (
        <div className="animate-fade-in mt-3 flex items-center justify-between gap-5">
          <label htmlFor="sim-documentacao" className="text-sm text-ink-2">
            <span className="block">Estimativa: ITBI de {reaisInteiros(custo.itbi)} e cartório de {reaisInteiros(custo.cartorio)}.</span>
            {!custo.itbiConfirmado && <span className="block">Confirme o ITBI com a prefeitura de {cidade}.</span>}
          </label>
          <CampoMoeda id="sim-documentacao" valor={valor} onChange={onValor} aria-label="Custo da documentação" className="max-w-36 border-line text-right font-bold focus:border-gold sm:max-w-48" />
        </div>
      )}
      <p className="mt-2 text-sm text-ink-2">{dica}</p>
    </div>
  );
}

/** De onde sai a entrada: programa do Estado, FGTS e o que sobra para combinar com a construtora. */
function Entrada({ partes, entrada, resto, morarBem, comMorarBem, onMorarBem, cotista, fgts, onFgts, vezes, onVezes, documentacao, custoDocumentacao }) {
  const daEntrada = partes.filter((p) => ["entrada", "fgts", "morar_bem"].includes(p.id));
  const cor = (id) => <span aria-hidden="true" className="mr-2 inline-block size-2.5 rounded-[2px] transition-colors duration-300" style={{ background: daEntrada.find((p) => p.id === id)?.cor ?? "#33517d" }} />;

  return (
    <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="divide-y divide-line-soft">
        {morarBem.atende && (
          <label className="flex cursor-pointer items-center justify-between gap-5 pb-4 has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-gold">
            <span>
              <span className="block text-[0.9375rem] font-bold">{cor("morar_bem")}Morar Bem: {reais(morarBem.valor)}</span>
              <span className="mt-0.5 block text-sm text-ink-2">{AVISO_MORAR_BEM}</span>
            </span>
            <input type="checkbox" checked={comMorarBem} onChange={(e) => onMorarBem(e.target.checked)} className="peer sr-only" />
            <span aria-hidden="true" className="relative h-7 w-12 shrink-0 rounded-full bg-line transition-colors after:absolute after:left-1 after:top-1 after:size-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-[#25b37c] peer-checked:after:translate-x-5" />
          </label>
        )}
        {cotista && (
          <div className="flex items-center justify-between gap-5 py-4 first:pt-0">
            <label htmlFor="sim-fgts">
              <span className="block text-[0.9375rem] font-bold">{cor("fgts")}FGTS</span>
              <span className="mt-0.5 block text-sm text-ink-2">Veja no aplicativo FGTS. A Caixa confere na análise.</span>
            </label>
            <CampoMoeda id="sim-fgts" valor={fgts} onChange={onFgts} className="max-w-36 border-line text-right font-bold focus:border-gold sm:max-w-48" />
          </div>
        )}
        {documentacao}
        <div className="pt-4">
          <div className="flex items-center justify-between gap-5">
            <label htmlFor="sim-vezes" className="text-[0.9375rem] font-bold">Dividir com a construtora</label>
            <output htmlFor="sim-vezes" className="text-base font-bold tabular-nums">{vezes === 1 ? "À vista" : `${vezes} vezes`}</output>
          </div>
          <Faixa id="sim-vezes" min={1} max={60} value={vezes} onChange={(e) => onVezes(Number(e.target.value))} />
          <p className="text-sm text-ink-2">Só a conta da divisão, sem correção. O número de vezes depende da construtora.</p>
        </div>
      </div>
      <div className="flex flex-col justify-center rounded-2xl bg-side px-6 py-5" aria-live="polite">
        <div aria-hidden="true" className="mb-5 flex h-3 overflow-hidden rounded-full bg-white/5">
          {["entrada", "fgts", "morar_bem"].map((id) => {
            const parte = daEntrada.find((p) => p.id === id);
            return <span key={id} className="h-full transition-[width] duration-500 ease-out" style={{ width: `${((parte?.valor ?? 0) / entrada) * 100}%`, background: parte?.cor }} />;
          })}
        </div>
        <p className="text-sm text-ink-2">{cor("entrada")}{resto < entrada ? "Falta para a entrada" : "Entrada"}</p>
        <p className="text-3xl font-bold tabular-nums tracking-tight"><NumeroVivo valor={resto} /></p>
        {vezes > 1 && resto > 0 && <p className="mt-1 text-[0.9375rem] text-ink-2">{vezes} vezes de <b className="font-bold tabular-nums text-gold"><NumeroVivo valor={resto / vezes} /></b></p>}
        {custoDocumentacao > 0 && <p className="mt-3 border-t border-line pt-3 text-sm text-ink-2">Com a documentação: <b className="font-bold tabular-nums text-ink"><NumeroVivo valor={resto + custoDocumentacao} /></b></p>}
      </div>
    </div>
  );
}

export function Resultado({ dados: respostas, empreendimento, empreendimentos, corretor, onEditar, onNova, onTrocarImovel }) {
  const [ajuste, setAjuste] = useState({ sistema: "SAC", prazo: null, entrada: null, parcelaMaxima: null });
  const [linhaEscolhida, setLinhaEscolhida] = useState(null);
  const [jurosEfetivos, setJurosEfetivos] = useState(() => regrasEm(hojeISO()).linhas.sbpe.jurosEfetivos);
  const [obraCaixa, setObraCaixa] = useState(true);
  const [doc, setDoc] = useState({ construtoraPaga: null, valor: null });
  const [seguroId, setSeguroId] = useState(null);
  const [comMorarBem, setComMorarBem] = useState(false);
  const [fgts, setFgts] = useState(null);
  const [vezes, setVezes] = useState(1);
  const [baixando, setBaixando] = useState(false);
  const [erroPdf, setErroPdf] = useState("");
  const [cliente, setCliente] = useState({ nome: "", unidade: "" });
  const ajustar = (mudanca) => setAjuste((a) => ({ ...a, ...mudanca }));

  // `entra`: se o cliente pode usar a linha. `valores`: a menor entrada e a parcela com os ajustes de agora.
  const opcoes = useMemo(() => Object.fromEntries(LINHAS.map(({ id }) => {
    const daLinha = { ...respostas, linha: id, jurosEfetivos, obraCaixa, resumo: true };
    return [id, { entra: simular(daLinha), valores: simular({ ...daLinha, ...ajuste, entrada: 0 }) }];
  })), [respostas, ajuste, jurosEfetivos, obraCaixa]);
  // Sem escolha, fica a primeira em que o cliente entra. A ordem vai da mais barata para a mais cara.
  const linha = opcoes[linhaEscolhida]?.entra.ok ? linhaEscolhida : LINHAS.find((l) => opcoes[l.id].entra.ok)?.id ?? "sbpe";
  const dados = useMemo(() => ({ ...respostas, linha, jurosEfetivos, obraCaixa }), [respostas, linha, jurosEfetivos, obraCaixa]);

  // `minimo`: a menor entrada possível com o prazo, o sistema e a parcela escolhidos.
  const inicial = useMemo(() => simular({ ...dados, sistema: ajuste.sistema }), [dados, ajuste.sistema]);
  const minimo = useMemo(() => simular({ ...dados, ...ajuste, entrada: 0 }), [dados, ajuste]);
  const r = useMemo(() => (ajuste.entrada > minimo.entrada ? simular({ ...dados, ...ajuste }) : minimo), [dados, ajuste, minimo]);

  // Quando é a renda que segura o financiamento: quanto precisaria ganhar para dar a entrada pedida, ou a menor da linha.
  const renda = useMemo(() => {
    if (!minimo.ok || minimo.entrada <= 0 || ajuste.parcelaMaxima) return null;
    const pedida = ajuste.entrada != null && ajuste.entrada < minimo.entrada ? ajuste.entrada : 0;
    const achada = rendaNecessaria({ ...dados, sistema: ajuste.sistema, prazo: ajuste.prazo }, pedida);
    return achada && achada.entrada < minimo.entrada - 1 ? achada : null;
  }, [dados, ajuste, minimo]);

  const enviar = podeEnviar();
  const botaoPdf = r.ok && (
    <>
      {enviar && (
        <button type="button" onClick={() => gerarPdf("enviarPdf")} disabled={baixando} className={BOTAO_OURO}>
          <Icon name="share" className="size-4.5" /> {baixando ? "Gerando PDF..." : "Enviar PDF"}
        </button>
      )}
      <button type="button" onClick={() => gerarPdf("baixarPdf")} disabled={baixando} className={enviar ? BOTAO : BOTAO_OURO}>
        <Icon name="download" className="size-4.5" /> {baixando && !enviar ? "Gerando PDF..." : "Baixar PDF"}
      </button>
    </>
  );
  const outros = (
    <OutrosImoveis dados={dados} empreendimentos={empreendimentos} sistema={ajuste.sistema} parcelaMaxima={ajuste.parcelaMaxima}
      onEscolher={(e) => { ajustar({ entrada: null }); setDoc({ construtoraPaga: null, valor: null }); onTrocarImovel(e); }} />
  );
  const acoes = (
    <div className="flex flex-wrap gap-3">
      <button type="button" onClick={onEditar} className={BOTAO}>Editar respostas</button>
      <button type="button" onClick={onNova} className={BOTAO}><Icon name="refresh" className="size-4" /> Nova simulação</button>
    </div>
  );

  if (!inicial.ok) {
    return (
      <div className="space-y-5">
        <div className={`${CARTAO} space-y-5`}>
          <div>
            <h2 className="text-lg font-semibold">Não dá para simular este caso</h2>
            <p className="mt-2 max-w-prose text-sm text-ink-2">{explicar(inicial)}</p>
          </div>
          {acoes}
        </div>
        {outros}
      </div>
    );
  }

  const seguros = r.ok ? r.seguros : [];
  // Sem escolha, fica o de menor parcela.
  const seguro = seguros.find((s) => s.id === seguroId) ?? [...seguros].sort((a, b) => a.primeiraParcela - b.primeiraParcela)[0];
  const morarBem = linha === "mcmv" ? avaliarMorarBem(dados) : { atende: false, valor: 0 };
  const valorMorarBem = comMorarBem ? morarBem.valor : 0;
  const usaFgts = dados.cotista && !dados.temOutroImovel && !dados.temFinanciamento;
  const valorFgts = usaFgts ? fgts ?? 0 : 0;
  const prazo = Math.min(ajuste.prazo ?? inicial.prazoMaximo, inicial.prazoMaximo);
  const partes = r.ok ? composicao(r, valorMorarBem, valorFgts) : [];
  const entradaMaxima = dados.valorImovel - inicial.subsidio;
  const resto = r.ok ? r.entrada - Math.min(r.entrada, valorMorarBem + valorFgts) : 0;
  const custo = r.ok && custoDaDocumentacao({ ...dados, financiamento: r.financiamento, primeiraCompra: !dados.temOutroImovel && !dados.temFinanciamento });
  const construtoraPaga = doc.construtoraPaga ?? construtoraCostumaPagar(linha, empreendimento);
  const custoDocumentacao = r.ok && !construtoraPaga ? doc.valor ?? custo.total : 0;

  async function gerarPdf(acao) {
    setErroPdf("");
    setBaixando(true);
    try {
      const pdf = await import("@/lib/simulador/pdf");
      await pdf[acao]({ resultado: r, seguro, dados, corretor, cliente, vezes, documentacao: custoDocumentacao, morarBem: valorMorarBem, fgts: valorFgts, empreendimento: empreendimento?.nome });
    } catch {
      setErroPdf("Não deu para gerar o PDF. Tente de novo.");
    } finally {
      setBaixando(false);
    }
  }

  return (
    <div className="space-y-5">
      {avisosDasRegras(inicial).map((aviso) => (
        <p key={aviso} role="alert" className="rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-sm text-ink">{aviso}</p>
      ))}

      <section className="relative overflow-hidden rounded-3xl border border-line">
        <CenaRecife calma className="absolute inset-0 size-full" />
        <div className="absolute inset-0 bg-linear-to-b from-[#081730]/70 via-[#081730]/45 to-[#081730]/55 lg:bg-linear-to-r lg:from-[#081730]/85 lg:via-[#081730]/30 lg:to-[#081730]/65" />
        <div className="relative flex flex-col gap-8 px-5 pt-6 sm:px-9 lg:flex-row lg:items-end lg:justify-between lg:pt-9">
          <div className="lg:self-start lg:pb-16">
            <p className="text-sm text-[#dfe7f4]">{empreendimento?.nome ?? "Imóvel escolhido"}, {dados.cidade}</p>
            {r.ok ? (
              <>
                <p className="mt-6 text-[0.9375rem] font-semibold text-white">Primeira parcela</p>
                <p aria-live="polite" className="text-[clamp(2.75rem,12.5vw,3.4rem)] font-extrabold leading-[1.1] tracking-[-0.045em] tabular-nums text-white lg:text-[4.75rem]"><NumeroVivo valor={seguro.primeiraParcela} doZero /></p>
                <p className="mt-2 text-[0.9375rem] text-[#dfe7f4]">
                  A última é de <b className="font-bold text-white">{reais(seguro.ultimaParcela)}</b>, em {prazoEmAnos(r.prazo)}
                </p>
              </>
            ) : (
              <p role="alert" className="mt-6 max-w-sm text-lg font-semibold text-white">{explicar(r)}</p>
            )}
            <Escolha total={2} escolhida={SISTEMAS.findIndex(([id]) => id === ajuste.sistema)} className="mt-6 max-w-sm bg-[#081730]/75" role="group" aria-label="Tipo de parcela">
              {SISTEMAS.map(([id, rotulo, nome]) => (
                <button key={id} type="button" onClick={() => ajustar({ sistema: id })} aria-pressed={ajuste.sistema === id} className={opcao(ajuste.sistema === id)}>
                  <span className="block font-bold">{rotulo}</span>
                  <span className="block text-xs font-normal">Tabela {nome}</span>
                </button>
              ))}
            </Escolha>
          </div>
          {r.ok && (
            <div className="mx-auto pb-[1.1rem] lg:mx-0">
              <PredioDoValor partes={partes} total={r.valorImovel} />
            </div>
          )}
        </div>
      </section>

      <Linhas opcoes={opcoes} linha={linha} onEscolher={(id) => { setLinhaEscolhida(id); ajustar({ entrada: null }); }} />

      <section className={`${CARTAO} relative`}>
        {/* Fica presa no topo enquanto o corretor mexe: dá para ver a parcela mudar sem rolar a tela. */}
        <div className="sticky top-[68px] z-[5] -mx-5 -mt-5 mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 rounded-t-2xl border-b border-line bg-[#10264a] px-5 py-3.5 sm:-mx-7 sm:-mt-7 sm:px-7 lg:top-[76px]">
          <h2 className="text-lg font-bold tracking-tight sm:text-xl">Ajuste do seu jeito</h2>
          {r.ok && <p className="text-sm text-ink-2">1ª parcela <b className="ml-1 text-lg font-bold tabular-nums tracking-tight text-gold sm:text-xl"><NumeroVivo valor={seguro.primeiraParcela} /></b></p>}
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
                {renda && <p className="mt-1 text-sm text-ink-2">Com renda de <b className="font-bold text-gold">{reaisInteiros(renda.renda)}</b>, a entrada cai para <b className="font-bold text-ink">{reais(renda.entrada)}</b>.</p>}
              </>
            )}
          </Ajuste>

          <Ajuste rotulo="Prazo" htmlFor="sim-prazo" valor={<output htmlFor="sim-prazo" className="text-base font-bold tabular-nums">{prazo} meses</output>}>
            <Faixa id="sim-prazo" min={Math.min(60, inicial.prazoMaximo)} max={inicial.prazoMaximo} value={prazo}
              onChange={(e) => ajustar({ prazo: Number(e.target.value) })} className="mt-2" />
            <p className="text-sm text-ink-2">{prazoEmAnos(prazo)}. O máximo neste caso é {inicial.prazoMaximo} meses.</p>
          </Ajuste>

          <Ajuste rotulo="Até quanto quer pagar por mês" htmlFor="sim-parcela"
            valor={<CampoMoeda id="sim-parcela" valor={ajuste.parcelaMaxima} onChange={(v) => ajustar({ parcelaMaxima: v })} placeholder="Sem limite" className="max-w-48 border-line text-right font-bold focus:border-gold" />}>
            <p className="text-sm text-ink-2">
              {linha === "sbpe" && ajuste.sistema === "PRICE"
                ? `No SBPE, a renda é medida pela parcela que diminui, mesmo na prestação fixa. Ela pode ir até ${reais(dados.renda * 0.3)}.`
                : `Pela renda, a parcela vai até ${reais(dados.renda * 0.3)}.`}
            </p>
          </Ajuste>

          {linha === "sbpe" && (
            <Ajuste rotulo="Juros do banco ao ano" htmlFor="sim-juros"
              valor={<CampoPorcento id="sim-juros" valor={jurosEfetivos} onChange={setJurosEfetivos} className="max-w-48 border-line text-right font-bold focus:border-gold" />}>
              <p className="text-sm text-ink-2">Se o banco passou outra taxa efetiva, troque aqui.</p>
            </Ajuste>
          )}

          {linha === "sbpe" && (
            <fieldset>
              <legend className="mb-2 text-sm text-ink-2">Quem financia a obra do prédio</legend>
              <Escolha total={2} escolhida={obraCaixa ? 0 : 1} className="border border-line bg-side">
                {[[true, "Caixa"], [false, "Outro banco"]].map(([valor, rotulo]) => (
                  <button key={rotulo} type="button" aria-pressed={obraCaixa === valor} onClick={() => { setObraCaixa(valor); ajustar({ entrada: null }); }} className={`${opcao(obraCaixa === valor)} font-bold`}>{rotulo}</button>
                ))}
              </Escolha>
              <p className="mt-2 text-sm text-ink-2">Com outro banco, a entrada é maior.</p>
            </fieldset>
          )}

          {seguros.length > 1 && (
            <fieldset>
              <legend className="mb-2 text-sm text-ink-2">Seguro obrigatório, com a primeira parcela de cada um</legend>
              <Escolha total={seguros.length} escolhida={seguros.indexOf(seguro)} className="border border-line bg-side">
                {seguros.map((s) => (
                  <button key={s.id} type="button" onClick={() => setSeguroId(s.id)} aria-pressed={s.id === seguro.id} className={opcao(s.id === seguro.id)}>
                    <span className="block text-xs font-normal">{s.rotulo}</span>
                    <span className="block font-bold tabular-nums">{reais(s.primeiraParcela)}</span>
                  </button>
                ))}
              </Escolha>
            </fieldset>
          )}
        </div>
      </section>

      {r.ok && (
        <div className="divide-y divide-line-soft rounded-2xl border border-line bg-card px-5 py-1.5 sm:px-7">
          {r.entrada > 0 && (
            <Dobra titulo="Como fechar a entrada" resumo={vezes > 1 && resto > 0 ? `${vezes} vezes de ${reais(resto / vezes)}` : reais(resto)}>
              <Entrada partes={partes} entrada={r.entrada} resto={resto}
                morarBem={morarBem} comMorarBem={comMorarBem} onMorarBem={setComMorarBem}
                cotista={usaFgts} fgts={fgts} onFgts={setFgts} vezes={vezes} onVezes={setVezes} custoDocumentacao={custoDocumentacao}
                documentacao={(
                  <Documentacao custo={custo} cidade={dados.cidade} construtoraPaga={construtoraPaga} onQuemPaga={(v) => setDoc((d) => ({ ...d, construtoraPaga: v }))}
                    valor={doc.valor ?? custo.total} onValor={(v) => setDoc((d) => ({ ...d, valor: v }))}
                    dica={empreendimento?.status === "pronto" ? "Em imóvel pronto, quase sempre é o comprador quem paga." : "A construtora confirma se paga neste empreendimento."} />
                )} />
            </Dobra>
          )}
          <Dobra titulo="Parcela ano a ano" resumo={`Total de ${reaisInteiros(seguro.total)} em ${prazoEmAnos(r.prazo)}`}>
            <Parcelas parcelas={seguro.parcelas} />
          </Dobra>
          <Dobra titulo="Juros e condições" resumo={`${porcento(r.jurosEfetivos)} ao ano`}>
            <dl className="grid sm:grid-cols-2 sm:gap-x-10">
              <Linha rotulo="Linha de crédito">{nomeDaLinha(r.linha)}</Linha>
              <Linha rotulo="Juros nominais">{porcento(r.jurosNominais)} ao ano</Linha>
              <Linha rotulo="Juros efetivos">{porcento(r.jurosEfetivos)} ao ano</Linha>
              <Linha rotulo="Cota máxima">{porcento(r.cota * 100)}</Linha>
              <Linha rotulo="Prazo máximo">{r.prazoMaximo} meses</Linha>
              <Linha rotulo="Custo total com tudo (CET)">{porcento(seguro.cet)} ao ano</Linha>
              <Linha rotulo="Custo dos seguros (CESH)">{porcento(seguro.cesh)}</Linha>
              <Linha rotulo="Soma das parcelas">{reais(seguro.total)}</Linha>
              <Linha rotulo="Correção do saldo">TR, não incluída nas parcelas</Linha>
            </dl>
          </Dobra>
        </div>
      )}

      <p className="text-sm font-medium text-ink">{avisoDaLinha(linha)}</p>

      {r.ok && (
        <section className={CARTAO}>
          <h2 className="text-xl font-bold tracking-tight">PDF da simulação</h2>
          <p className="mt-1 text-sm text-ink-2">Sai com os valores e as respostas, pronto para a construtora.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
            {[["nome", "Nome do cliente"], ["unidade", "Unidade"]].map(([campo, rotulo]) => (
              <label key={campo} className="block text-sm text-ink-2">
                {rotulo} <span className="text-ink-3">(opcional)</span>
                <input value={cliente[campo]} onChange={(e) => setCliente((c) => ({ ...c, [campo]: e.target.value }))} maxLength={60} autoComplete="off"
                  className="mt-1.5 h-12 w-full rounded-xl border border-line bg-card-2 px-3.5 text-base text-ink outline-none focus:border-gold sm:text-sm" />
              </label>
            ))}
            <div className="flex flex-wrap gap-3 sm:col-span-2 lg:col-span-1">{botaoPdf}</div>
          </div>
          {erroPdf && <p role="alert" className="mt-3 text-sm text-danger">{erroPdf}</p>}
        </section>
      )}
      {acoes}

      {outros}
    </div>
  );
}
