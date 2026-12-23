import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import { SEGMENTOS_HOME, ordenarCatalogo } from "@/lib/catalogoHome";
import { abrirImovel } from "@/lib/transicao";
import { BotaoFavorito, useFavoritos } from "../favoritos";
import { Etiquetas, Foto } from "./pecas";

const POR_PAGINA = 6;
const POR_PAGINA_CELULAR = 4;
// No celular a lista fica em uma coluna: menos cartões por vez deixam a página mais curta.
const porPagina = () =>
  typeof window !== "undefined" && window.matchMedia?.("(max-width: 639px)")?.matches ? POR_PAGINA_CELULAR : POR_PAGINA;

export function CartaoImovel({ p, i, onFalar }) {
  const destino = `/imoveis/${p.id}`;
  const navigate = useNavigate();
  const abrir = (evento) => abrirImovel(evento, navigate);
  const ehParcela = p.precoRotulo === "Parcelas a partir de";
  const temValor = p.precoMin != null || ehParcela;
  const ficha = [p.quartosTexto, p.area].filter(Boolean).join(", ");

  return (
    <div>
      <article data-imovel className="group flex h-full min-w-0 flex-col text-[#0b203b]">
        <div className="relative overflow-hidden rounded-2xl">
          <Link to={destino} onClick={abrir} aria-label={`Ver detalhes de ${p.title}`} className="block aspect-[4/3] overflow-hidden">
            <Foto p={p} className="size-full object-cover transition-transform duration-700" />
          </Link>
          <div className="absolute left-3 top-3">
            <Etiquetas p={p} tamanho="text-sm" />
          </div>
          <BotaoFavorito id={p.id} titulo={p.title} className="absolute right-2 top-2 size-11!" />
        </div>

        <div className="flex flex-1 flex-col pt-3">
          {/* Área de toque de 44 px sem mudar o espaço do título (padding compensado pela margem negativa). */}
          <Link
            to={destino}
            onClick={abrir}
            className="-mb-2.5 mt-[-6px] block py-2.5 text-[19px] font-bold leading-snug tracking-tight text-[#0b203b] underline-offset-4 hover:underline hover:decoration-[#c99041]"
          >
            <span className="line-clamp-2">{p.title}</span>
          </Link>
          <p className="mt-1 truncate text-[15px] text-[#516783]">
            {[p.bairro, p.cidade].filter((v) => v && v !== "A confirmar").join(", ")}
          </p>
          {(ficha || p.construtora) && <p className="text-[15px] text-[#516783]">{[ficha, p.construtora].filter(Boolean).join(", ")}</p>}

          <div className="mt-auto flex items-end justify-between gap-3 pt-3">
            <div className="min-w-0">
              <p className="text-sm text-[#516783]">{temValor ? p.precoRotulo : "Valores"}</p>
              <p className="mt-0.5 truncate text-[22px] font-bold leading-tight tracking-tight tabular-nums">
                {temValor ? (
                  ehParcela ? (
                    <>
                      {p.precoValor.replace("/mês", "")}
                      <span className="ml-0.5 text-sm font-medium text-[#516783]">/mês</span>
                    </>
                  ) : p.precoValor
                ) : "Sob consulta"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onFalar(p)}
              className="inline-flex min-h-11 shrink-0 items-center rounded-xl border border-[#0b203b] px-3.5 text-sm font-semibold text-[#0b203b] transition-colors hover:bg-[#0b203b] hover:text-white"
            >
              Tenho interesse
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}

export default function ListaEmpreendimentos({
  itens,
  carregando,
  chips,
  segmento,
  onSegmento,
  onRemoverChip,
  onLimpar,
  onFalar,
  segmentosDisponiveis = SEGMENTOS_HOME.map((s) => s.id),
}) {
  const { ids } = useFavoritos();
  const [ordem, setOrdem] = useState("relevancia");
  const [soFavoritos, setSoFavoritos] = useState(false);
  const [limite, setLimite] = useState(porPagina);

  const lista = useMemo(() => {
    const base = soFavoritos ? itens.filter((item) => ids.includes(item.id)) : itens;
    return ordenarCatalogo(base, ordem);
  }, [itens, ids, ordem, soFavoritos]);

  useEffect(() => {
    setLimite(porPagina());
  }, [itens, ordem, soFavoritos]);

  return (
    <section id="lista" aria-labelledby="titulo-lista" className="pb-c-catalog mx-auto max-w-7xl scroll-mt-24 px-4 pt-12 sm:px-6 sm:pt-16">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="titulo-lista" className="text-2xl font-bold tracking-tight sm:text-[32px]">
            {chips.length ? "Resultados para você" : "Empreendimentos à venda"}
          </h2>
          <p className="mt-1 text-sm text-ink-2" aria-live="polite">
            {carregando ? "Carregando…" : `${lista.length} ${lista.length === 1 ? "empreendimento encontrado" : "empreendimentos encontrados"}`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoFavoritos((valor) => !valor)}
            aria-pressed={soFavoritos}
            className={`min-h-11 rounded-xl border px-3 text-sm font-semibold transition-colors ${
              soFavoritos ? "border-[#c89650] bg-[#fff5e5] text-[#83561b]" : "border-line bg-white text-ink-2 hover:text-ink"
            }`}
          >
            Favoritos{ids.length ? ` (${ids.length})` : ""}
          </button>
          <select
            value={ordem}
            onChange={(evento) => setOrdem(evento.target.value)}
            aria-label="Ordenar imóveis"
            className="min-h-11 rounded-xl border border-line bg-white px-3 text-sm font-semibold text-ink-2 outline-none focus:border-[#c89650]"
          >
            <option value="relevancia">Em destaque</option>
            <option value="menor">Menor valor</option>
            <option value="entrega">Prazo mais curto</option>
          </select>
        </div>
      </div>

      {/* Barra de perfis fixa no topo da lista */}
      <div className="pb-d-pilulas sticky top-[72px] z-20 -mx-4 mb-6 flex gap-6 overflow-x-auto border-b border-[#d3dce7] px-4 sm:mx-0 sm:px-0">
        {[{ id: "", rotulo: "Todos" }, ...SEGMENTOS_HOME.filter((s) => segmentosDisponiveis.includes(s.id) || s.id === segmento)].map((opcao) => {
          const ativo = segmento === opcao.id;
          return (
            <button
              key={opcao.id || "todos"}
              type="button"
              onClick={() => onSegmento(opcao.id)}
              aria-pressed={ativo}
              className={`-mb-px min-h-12 shrink-0 border-b-2 text-[15px] font-semibold transition-colors ${ativo ? "border-[#0b203b] text-[#0b203b]" : "border-transparent text-[#516783] hover:text-[#0b203b]"}`}
            >
              {opcao.rotulo}
            </button>
          );
        })}
      </div>

      {chips.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-2" aria-label="Filtros aplicados">
          {chips.map(([campo, texto]) => (
            <button
              key={campo}
              type="button"
              onClick={() => onRemoverChip(campo)}
              className="inline-flex min-h-11 items-center gap-1 rounded-full border border-[#dabd92] bg-[#fff5e6] px-3 text-sm font-semibold text-[#77511d]"
            >
              {texto} <Icon name="x" className="size-3.5" />
            </button>
          ))}
          <button type="button" onClick={onLimpar} className="min-h-11 px-2 text-sm font-medium text-ink-2 underline-offset-2 hover:underline">
            Limpar filtros
          </button>
        </div>
      )}

      {carregando ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          {[0, 1, 2].map((indice) => <div key={indice} className="h-96 animate-pulse rounded-2xl bg-[#e2e8f0]" />)}
        </div>
      ) : lista.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-card p-10 text-center">
          <p className="text-ink-2">
            {soFavoritos
              ? ids.length === 0
                ? "Você ainda não adicionou imóveis aos favoritos."
                : "Nenhum favorito corresponde aos filtros selecionados."
              : "Nenhum empreendimento com esses filtros, mas um especialista pode achar o ideal para você."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSoFavoritos(false);
                onLimpar();
              }}
              className="min-h-11 rounded-full border border-line px-5 text-sm font-semibold"
            >
              Ver todos
            </button>
            <button type="button" onClick={() => onFalar(null)} className="min-h-11 rounded-xl bg-[#e9ad5a] px-5 text-sm font-semibold text-[#08152b]">
              Falar com especialista
            </button>
          </div>
        </div>
      ) : (
        <div className="grid items-stretch gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {lista.slice(0, limite).map((item, indice) => (
            <CartaoImovel key={item.id} p={item} i={indice} onFalar={onFalar} />
          ))}
        </div>
      )}

      {lista.length > limite && (
        <button
          type="button"
          onClick={() => setLimite((atual) => atual + porPagina())}
          className="mt-10 block min-h-12 w-full rounded-xl border border-[#0b203b] px-8 text-[15px] font-semibold text-[#0b203b] transition-colors hover:bg-[#0b203b] hover:text-white sm:w-auto"
        >
          Ver mais {Math.min(porPagina(), lista.length - limite)} empreendimentos
        </button>
      )}
    </section>
  );
}
