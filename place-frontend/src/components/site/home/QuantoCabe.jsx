import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { resumirProntos, resumirSegmentos, valorCurto } from "@/lib/catalogoHome";
import { separarPorFaixa } from "@/lib/quantoCabe";
import { abrirImovel } from "@/lib/transicao";

const LINK = "min-h-11 font-semibold text-[#8a5d22] underline underline-offset-4";
const plural = (n) => `${n} ${n === 1 ? "imóvel" : "imóveis"}`;
const valorDaFaixa = (faixa, segmento) =>
  !faixa.valor ? "Sem limite" : segmento === "mcmv" ? `R$ ${faixa.valor}` : valorCurto(Number(faixa.valor));

function Miniatura({ item, cabe, atraso }) {
  const navigate = useNavigate();
  return (
    <Link
      to={`/imoveis/${item.id}`}
      onClick={(e) => abrirImovel(e, navigate)}
      tabIndex={-1}
      style={{ transitionDelay: `${atraso}ms` }}
      className={`pb-cabe-foto group relative block aspect-[4/3] ${cabe ? "" : "pb-cabe-foto-fora"}`}
    >
      {item.image
        ? <img src={item.miniatura || item.image} alt="" loading="lazy" decoding="async" className="size-full rounded-[5px] object-cover" />
        : <span className="block size-full rounded-[5px] bg-[#c4d0de]" />}
      <span className="pb-cabe-nome pointer-events-none absolute bottom-[calc(100%+6px)] left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#0b203b] px-2.5 py-1.5 text-sm font-semibold text-white">
        {item.title}, {item.precoValor}
      </span>
    </Link>
  );
}

/** Perfil com poucos imóveis: a régua ficaria vazia, então eles aparecem grandes, com nome e preço. */
function FotoGrande({ item }) {
  const navigate = useNavigate();
  return (
    <li className="min-w-0">
      <Link to={`/imoveis/${item.id}`} onClick={(e) => abrirImovel(e, navigate)} className="group flex items-center gap-4 sm:block">
        {item.image
          ? <img src={item.image} alt="" loading="lazy" decoding="async" className="aspect-[4/3] w-32 shrink-0 rounded-xl object-cover sm:w-full" />
          : <span className="block aspect-[4/3] w-32 shrink-0 rounded-xl bg-[#c4d0de] sm:w-full" />}
        <span className="min-w-0 sm:mt-3 sm:block">
          <b className="block text-[17px] font-bold leading-snug underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-[#ad7832]">{item.title}</b>
          <span className="block truncate text-[15px] text-[#516783]">{[item.bairro, item.cidade].filter(Boolean).join(", ")}</span>
          <span className="block text-[15px] font-semibold tabular-nums">{item.precoValor}</span>
        </span>
      </Link>
    </li>
  );
}

/** A pessoa arrasta até o valor que cabe, e os imóveis que entram acendem. Cada foto é um imóvel de verdade do catálogo. */
export default function QuantoCabe({ itens, onVer, onPronto, onBuscarUsado }) {
  const segmentos = useMemo(() => resumirSegmentos(itens), [itens]);
  const prontos = useMemo(() => resumirProntos(itens), [itens]);
  const [escolhido, setEscolhido] = useState(null);
  const [posicao, setPosicao] = useState(null);

  const segmento = segmentos.find((s) => s.id === escolhido) ?? segmentos[0];
  const faixas = useMemo(() => (segmento ? separarPorFaixa(itens, segmento.id) : []), [itens, segmento]);
  if (segmentos.length < 2) return null;

  const ultima = faixas.length - 1;
  // Começa no meio: já mostra o que cabe e o que ainda não cabe.
  const atual = Math.min(posicao ?? Math.floor(ultima / 2), ultima);
  const total = faixas.slice(0, atual + 1).reduce((soma, f) => soma + f.itens.length, 0);
  const faixa = faixas[atual];
  const mcmv = segmento.id === "mcmv";
  const poucos = segmento.quantidade <= 3;
  const comRegua = !poucos && faixas.length > 1;
  const limite = faixa ? valorDaFaixa(faixa, segmento.id) : null;

  return (
    <section aria-labelledby="pb-cabe-titulo" className="mx-auto max-w-7xl px-4 pt-14 text-[#0b203b] sm:px-6 sm:pt-20">
      <h2 id="pb-cabe-titulo" className="text-2xl font-bold tracking-tight sm:text-[32px] sm:leading-tight">Quanto cabe no seu bolso?</h2>

      <div className="pb-d-pilulas -mx-4 mt-4 flex gap-6 overflow-x-auto border-b border-[#d3dce7] px-4 sm:mx-0 sm:px-0" role="group" aria-label="Perfil do imóvel">
        {segmentos.map((s) => {
          const ativo = s.id === segmento.id;
          return (
            <button key={s.id} type="button" aria-pressed={ativo} onClick={() => { setEscolhido(s.id); setPosicao(null); }}
              className={`-mb-px min-h-12 shrink-0 border-b-2 text-[15px] font-semibold transition-colors ${ativo ? "border-[#0b203b]" : "border-transparent text-[#516783] hover:text-[#0b203b]"}`}>
              {s.rotulo}
            </button>
          );
        })}
      </div>

      <div className="mt-6 grid gap-x-14 gap-y-5 sm:mt-8 lg:grid-cols-[19rem_minmax(0,1fr)] lg:items-end">
        {/* No celular: valor, fotos, régua e só então o botão. No PC, tudo isso fica na coluna da esquerda. */}
        <div className="max-lg:contents">
          {comRegua ? (
            <p aria-live="polite">
              <span className="block text-[17px] text-[#516783]">{faixa.valor ? "Até" : "Com"}</span>
              <b className={`mt-1 block ${limite.length > 7 ? "text-[clamp(2.75rem,5vw,3.6rem)]" : "text-[clamp(3rem,6vw,4.5rem)]"} whitespace-nowrap font-extrabold leading-none tracking-[-.04em] tabular-nums`}>{limite}</b>
              <span className="mt-2 block text-[17px] text-[#516783]">
                {mcmv && faixa.valor ? "por mês, " : ""}{total === 1 ? "cabe" : "cabem"} <b className="font-bold text-[#0b203b]">{plural(total)}</b>
              </span>
            </p>
          ) : (
            <p className="text-[17px] text-[#516783]">
              {segmento.chamadaPreco ? <>{segmento.chamadaPreco.rotulo} <b className="block text-[clamp(2.6rem,5vw,3.8rem)] font-extrabold leading-tight tracking-[-.04em] text-[#0b203b]">{segmento.chamadaPreco.valor}</b></> : null}
              {plural(segmento.quantidade)}
            </p>
          )}
          <button type="button" onClick={() => onVer({ segmento: segmento.id, faixa: comRegua ? faixa.valor : "" })}
            className="min-h-12 rounded-xl bg-[#e9ad5a] max-lg:order-2 sm:justify-self-start lg:mt-6 px-6 text-[15px] font-bold text-[#08152b] transition-colors hover:bg-[#f3c47a]">
            Ver {comRegua ? (total === 1 ? "o imóvel" : `os ${total} imóveis`) : "todos"}
          </button>
          {mcmv && <p className="text-sm leading-relaxed text-[#516783] max-lg:order-3 lg:mt-4">Parcela inicial de cada lançamento. A sua depende da renda e da análise de crédito.</p>}
        </div>

        {poucos && (
          <ul className="grid gap-4 max-lg:order-1 sm:grid-cols-3 sm:gap-5">
            {itens.filter((i) => i.segmento === segmento.id).map((item) => <FotoGrande key={item.id} item={item} />)}
          </ul>
        )}
        {!poucos && faixas.length > 0 && (
          <div className="min-w-0 max-lg:order-1">
            <div aria-hidden="true" className="grid gap-x-1.5 sm:gap-x-3" style={{ gridTemplateColumns: `repeat(${faixas.length}, minmax(0, 1fr))` }}>
              {faixas.map((f, i) => (
                <div key={f.valor || "acima"} className="pb-cabe-pilha" style={{ "--n": f.itens.length }}>
                  {f.itens.map((item, n) => <Miniatura key={item.id} item={item} cabe={i <= atual} atraso={n * 14} />)}
                </div>
              ))}
            </div>
            {comRegua && (
              <>
                <input
                  type="range" min={0} max={ultima} step={1} value={atual}
                  onChange={(e) => setPosicao(Number(e.target.value))}
                  aria-label={mcmv ? "Parcela que cabe no mês" : "Valor máximo do imóvel"}
                  aria-valuetext={`${faixa.valor ? `até ${limite}${mcmv ? " por mês" : ""}` : "sem limite"}, ${plural(total)}`}
                  className="pb-cabe-regua mt-2"
                  style={{ "--meia": `${50 / faixas.length}%`, "--cheio": `${(atual / ultima) * 100}%` }}
                />
                <div className="grid text-center" style={{ gridTemplateColumns: `repeat(${faixas.length}, minmax(0, 1fr))` }}>
                  {faixas.map((f, i) => (
                    <button key={f.valor || "acima"} type="button" tabIndex={-1} onClick={() => setPosicao(i)}
                      className={`min-h-11 text-sm tabular-nums transition-colors sm:text-[15px] ${i === atual ? "font-bold" : "text-[#516783] hover:text-[#0b203b]"}`}>
                      {valorDaFaixa(f, segmento.id)}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <p className="mt-6 flex flex-wrap gap-x-6 text-[15px] text-[#516783]">
        {prontos && onPronto && <button type="button" onClick={onPronto} className={LINK}>Prontos para morar ({prontos.quantidade})</button>}
        {onBuscarUsado && <button type="button" onClick={onBuscarUsado} className={LINK}>Pedir a busca de um usado</button>}
      </p>
    </section>
  );
}
