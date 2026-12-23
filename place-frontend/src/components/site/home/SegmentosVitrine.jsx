import { useMemo } from "react";
import { resumirProntos, resumirSegmentos } from "@/lib/catalogoHome";

const LINHA =
  "group grid min-h-16 w-full grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-6 gap-y-0.5 py-3.5 text-left sm:grid-cols-[minmax(0,1fr)_auto_7.5rem] sm:py-5";

function Linha({ nome, quantidade, chamadaPreco, ativo, onClick }) {
  return (
    <li>
      <button type="button" onClick={onClick} aria-pressed={ativo} className={LINHA}>
        <strong className={`text-xl font-bold tracking-tight underline-offset-[6px] sm:text-2xl ${ativo ? "underline decoration-[#c99041] decoration-2" : "group-hover:underline group-hover:decoration-[#c99041] group-hover:decoration-2"}`}>{nome}</strong>
        <span className="text-right text-[15px] text-[#516783] max-sm:row-span-2 max-sm:self-center">
          {chamadaPreco ? <>{chamadaPreco.rotulo.toLowerCase()} <b className="text-lg font-bold tabular-nums text-[#0b203b] max-sm:block">{chamadaPreco.valor}</b></> : "sob consulta"}
        </span>
        <span className="text-[15px] tabular-nums text-[#516783] sm:text-right">{quantidade} {quantidade === 1 ? "imóvel" : "imóveis"}</span>
      </button>
    </li>
  );
}

/** Atalhos por perfil, em forma de tabela de preços: o que é, quanto custa para entrar e quantos há. */
export default function SegmentosVitrine({ itens, ativo, onEscolher, prontoAtivo = false, onPronto, onBuscarUsado }) {
  const segmentos = useMemo(() => resumirSegmentos(itens), [itens]);
  const prontos = useMemo(() => resumirProntos(itens), [itens]);
  if (segmentos.length < 2) return null;

  return (
    <section aria-labelledby="pb-d-perfis" className="mx-auto grid max-w-7xl gap-x-16 gap-y-5 px-4 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[19rem_minmax(0,1fr)]">
      <div>
        <h2 id="pb-d-perfis" className="text-2xl font-bold tracking-tight text-[#0b203b] sm:text-[32px] sm:leading-tight">Comece pelo preço</h2>
        {onBuscarUsado && (
          <p className="mt-3 text-[15px] leading-relaxed text-[#516783]">
            Procura um usado? Diga bairro, quartos e valor, e a gente busca com as imobiliárias parceiras.{" "}
            <button type="button" onClick={onBuscarUsado} className="min-h-11 font-semibold text-[#8a5d22] underline underline-offset-4">Pedir uma busca</button>
          </p>
        )}
      </div>
      <ul className="divide-y divide-[#d3dce7] border-y border-[#d3dce7] text-[#0b203b]">
        {segmentos.map((s) => (
          <Linha key={s.id} nome={s.rotulo} quantidade={s.quantidade} chamadaPreco={s.chamadaPreco} ativo={ativo === s.id} onClick={() => onEscolher(ativo === s.id ? "" : s.id)} />
        ))}
        {prontos && onPronto && <Linha nome="Pronto para morar" quantidade={prontos.quantidade} chamadaPreco={prontos.chamadaPreco} ativo={prontoAtivo} onClick={onPronto} />}
      </ul>
    </section>
  );
}
