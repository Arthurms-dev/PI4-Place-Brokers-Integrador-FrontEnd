import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import LogoHero from "./LogoHero";
import pinoPlace from "@/assets/logo-pino.svg";
import { ETAPAS_HOME, PRAZOS_HOME, numerosDoCatalogo, opcoesDeFaixa } from "@/lib/catalogoHome";
import { abrirImovel } from "@/lib/transicao";

const campo =
  "h-12 w-full min-w-0 rounded-xl border border-[#d5dce6] bg-[#fff] px-3.5 text-sm text-[#102843] outline-none transition-[border-color,box-shadow] focus:border-[#c99041] focus:shadow-[0_0_0_3px_rgba(233,173,90,.15)]";
const rotulo = "mb-1 block text-sm font-semibold text-[#51657d]";

export default function Hero({ itens, filtros, onFiltros, sugestoes, onBuscar }) {
  const [comErro, setComErro] = useState([]);
  const [indice, setIndice] = useState(0);
  const [saindo, setSaindo] = useState(null);
  const [parado, setParado] = useState(false);
  const navigate = useNavigate();

  const fotos = itens.filter((item) => item.image && !comErro.includes(item.id)).slice(0, 5);
  const indiceAtual = indice % Math.max(fotos.length, 1);
  const destaque = fotos[indiceAtual];
  const proxima = fotos[(indiceAtual + 1) % Math.max(fotos.length, 1)];
  // A próxima foto já chega baixada: a troca não pisca.
  useEffect(() => {
    if (proxima?.image) new Image().src = proxima.image;
  }, [proxima?.image]);
  // A foto que sai fica por baixo enquanto a nova aparece.
  const trocar = (posicao) => {
    if (posicao === indiceAtual) return;
    setSaindo(destaque);
    setIndice(posicao);
  };
  const numeros = useMemo(() => numerosDoCatalogo(itens), [itens]);
  // No celular, Situação/Prazo/Valor/Quartos ficam atrás de "Mais filtros" (no desktop, sempre à vista).
  const [avancados, setAvancados] = useState(false);
  const filtrosAtivos = ["tag", "prazo", "faixa", "quartos"].filter((chave) => filtros[chave]).length;
  const avancado = `${avancados ? "block" : "hidden"} min-w-0 max-lg:order-2 lg:block`;
  const faixas = opcoesDeFaixa(filtros.segmento);
  const destaqueTemValor = destaque && (destaque.precoMin != null || destaque.parcelaMin != null);

  const atualizar = (chave) => (evento) => onFiltros({ ...filtros, [chave]: evento.target.value });

  return (
    <section className="pb-c-hero relative isolate overflow-hidden" aria-labelledby="pb-home-hero-title">
      <div className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 lg:pb-14">
        <div className="grid items-center gap-8 lg:grid-cols-[.8fr_1.2fr] lg:gap-12">
          <div className="pb-c-hero-copy relative z-10 py-4 lg:py-6">
            {/* No celular o logo fica menor (o header já mostra o logo ao rolar) para a busca e o destaque caberem na primeira tela. */}
            <LogoHero className="max-w-[168px] sm:max-w-[400px] lg:max-w-[440px]" />

            <h1
              id="pb-home-hero-title"
              className="mt-7 max-w-[540px] font-sans text-[clamp(2.5rem,3.3vw,3.2rem)] font-extrabold leading-[1.1] tracking-[-.03em] text-[#0b203b]"
            >
              Seu próximo lugar é com a Place.
            </h1>

            <p className="mt-5 max-w-[470px] text-[15px] leading-7 text-[#526780] sm:text-[17px]">
              Do primeiro apê com parcelas que cabem no bolso ao alto padrão: os lançamentos das melhores construtoras, com quem conhece cada detalhe.
            </p>

            {numeros.empreendimentos > 1 && (
              <p className="pb-c-numeros mt-4 text-balance text-[15px] font-semibold text-[#0b203b]">
                {numeros.empreendimentos} empreendimentos{numeros.construtoras > 1 ? ` de ${numeros.construtoras} construtoras` : ""}{numeros.menorParcela != null ? `, com parcelas a partir de R$\u00a0${numeros.menorParcela}` : ""}.
              </p>
            )}
          </div>

          <div className="pb-c-hero-visual group/hero relative min-w-0">
            <div className="pb-c-photo relative overflow-hidden bg-[#0b203b]">
              {destaque ? (
                <>
                  {saindo && saindo.id !== destaque.id && <img src={saindo.image} alt="" className="absolute inset-0 size-full object-cover" />}
                  <img
                    key={destaque.id}
                    src={destaque.image}
                    alt={`Imagem do empreendimento ${destaque.title}`}
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                    onError={() => setComErro((atual) => (atual.includes(destaque.id) ? atual : [...atual, destaque.id]))}
                    className="pb-c-photo-image absolute inset-0 size-full object-cover"
                  />
                </>
              ) : (
                // Enquanto os destaques carregam (a API do plano gratuito pode demorar para acordar): fundo da marca Place.
                <div className="pb-hero-fundo absolute inset-0 z-[1]" role="img" aria-label="Place Brokers: carregando os destaques">
                  <span className="absolute inset-x-0 top-[7%] bottom-[42%] flex justify-center sm:top-[8%] sm:bottom-[30%]">
                    <span className="pb-hero-fundo-pino flex h-full">
                      <img src={pinoPlace} alt="" aria-hidden="true" decoding="async" className="h-full w-auto max-w-none" />
                    </span>
                  </span>
                  <div className="absolute inset-x-6 bottom-6 sm:inset-x-8 sm:bottom-8">
                    <p className="mt-1 text-lg font-extrabold text-white sm:text-xl">Separando os melhores destaques</p>
                    <span className="pb-hero-fundo-barra mt-3 block h-1 w-40 overflow-hidden rounded-full bg-white/15" />
                  </div>
                </div>
              )}
            </div>

            {/* Placa do imóvel, como na fachada da obra: nome, bairro e preço sempre legíveis, fora da foto. */}
            {destaque && (
              <div className="pb-c-placa bg-[#0b203b] text-white">
                <Link to={`/imoveis/${destaque.id}`} onClick={(e) => { const foto = e.currentTarget.closest(".pb-c-hero-visual").querySelector(".pb-c-photo-image"); abrirImovel(e, navigate, foto); }} className="group flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
                  <span className="min-w-0">
                    <b className="block text-xl font-bold tracking-tight underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-[#e9ad5a] sm:text-2xl">{destaque.title}</b>
                    <span className="block text-[15px] text-[#b9c8dc]">{[destaque.bairro, destaque.city].filter(Boolean).join(", ")}</span>
                  </span>
                  {destaqueTemValor && (
                    <span className="text-[15px] text-[#b9c8dc]">
                      {destaque.precoRotulo} <b className="text-xl font-bold tracking-tight text-white sm:block sm:text-2xl">{destaque.precoValor}</b>
                    </span>
                  )}
                </Link>
                {fotos.length > 1 && (
                  <div className="mt-4 flex items-center gap-2">
                    {fotos.map((foto, posicao) => {
                      const atual = posicao === indiceAtual;
                      return (
                        <button
                          key={foto.id}
                          type="button"
                          aria-label={`Mostrar ${foto.title}`}
                          aria-current={atual ? "true" : undefined}
                          onClick={() => { setParado(true); trocar(posicao); }}
                          className={`relative h-12 min-w-0 flex-1 overflow-hidden rounded-lg transition-opacity ${atual ? "" : "opacity-55 hover:opacity-100"}`}
                        >
                          <img src={foto.miniatura || foto.image} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
                          {/* A barra é o relógio: quando ela enche, entra o próximo imóvel. */}
                          {atual && <span onAnimationEnd={() => trocar((indiceAtual + 1) % fotos.length)} className={`pb-c-relogio ${parado ? "pb-c-relogio-parado" : ""}`} />}
                        </button>
                      );
                    })}
                    <button type="button" onClick={() => setParado((v) => !v)} aria-label={parado ? "Voltar a passar os imóveis" : "Parar de passar os imóveis"}
                      className="pb-c-pausa grid size-11 shrink-0 place-items-center rounded-lg text-[#b9c8dc] transition-colors hover:text-white">
                      <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden="true">{parado ? <path d="M4 2.5v11l9-5.500z" /> : <path d="M4 2.500h3v11H4zM9 2.500h3v11H9z" />}</svg>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <form
          onSubmit={(evento) => {
            evento.preventDefault();
            onBuscar();
          }}
          aria-label="Encontrar empreendimentos"
          className="pb-c-search mt-7 rounded-3xl bg-white p-4 sm:p-5 lg:mt-8"
        >
          {/* O perfil (MCMV, médio, alto, litoral) já está na vitrine de segmentos e na barra fixa da lista. */}
          <h2 className="mb-3 text-[15px] font-bold text-[#102843]">Encontre o imóvel certo</h2>

          <div className="grid grid-cols-2 items-end gap-3 lg:grid-cols-[1.5fr_.9fr_.9fr_1fr_.75fr_auto]">
            <label className="col-span-2 block min-w-0 lg:col-span-1">
              <span className={rotulo}>Cidade, bairro ou imóvel</span>
              <input
                list="pb-c-sugestoes"
                type="search"
                autoComplete="off"
                value={filtros.texto}
                onChange={atualizar("texto")}
                placeholder="Onde você quer morar?"
                className={campo}
              />
              <datalist id="pb-c-sugestoes">
                {sugestoes.map((sugestao) => <option key={sugestao} value={sugestao} />)}
              </datalist>
            </label>

            <button
              type="button"
              onClick={() => setAvancados((v) => !v)}
              aria-expanded={avancados}
              aria-controls="pb-c-filtros-avancados"
              className="inline-flex h-12 min-w-0 items-center justify-between gap-2 rounded-xl border border-[#d5dce6] px-3.5 text-sm font-semibold text-[#102843] lg:hidden"
            >
              <span className="truncate">Mais filtros{filtrosAtivos > 0 ? ` (${filtrosAtivos})` : ""}</span>
              <Icon name="chevronDown" className={`size-4 transition-transform ${avancados ? "rotate-180" : ""}`} />
            </button>

            <div id="pb-c-filtros-avancados" className="contents">
            <label className={avancado}>
              <span className={rotulo}>Situação</span>
              <select value={filtros.tag} onChange={atualizar("tag")} className={campo}>
                <option value="">Todas</option>
                {ETAPAS_HOME.map((etapa) => (
                  <option key={etapa} value={etapa}>{etapa === "Pronto" ? "Pronto para morar" : etapa}</option>
                ))}
              </select>
            </label>

            <label className={avancado}>
              <span className={rotulo}>Prazo</span>
              <select value={filtros.prazo} onChange={atualizar("prazo")} className={campo}>
                <option value="">Qualquer</option>
                {PRAZOS_HOME.map((prazo) => <option key={prazo.valor} value={prazo.valor}>{prazo.rotulo}</option>)}
              </select>
            </label>

            <label className={avancado}>
              <span className={rotulo}>{filtros.segmento === "mcmv" ? "Parcela" : "Valor"}</span>
              <select value={filtros.faixa} onChange={atualizar("faixa")} className={campo}>
                <option value="">Sem limite</option>
                {faixas.map((faixa) => <option key={faixa.valor} value={faixa.valor}>{faixa.rotulo}</option>)}
              </select>
            </label>

            <label className={avancado}>
              <span className={rotulo}>Quartos</span>
              <select value={filtros.quartos} onChange={atualizar("quartos")} className={campo}>
                <option value="">Qualquer</option>
                <option value="1">1+</option>
                <option value="2">2+</option>
                <option value="3">3+</option>
              </select>
            </label>
            </div>

            <button
              type="submit"
              className="pb-c-primary inline-flex h-12 min-w-0 items-center justify-center gap-2 rounded-xl bg-[#e9ad5a] px-5 text-sm font-bold text-[#08152b] transition-colors hover:bg-[#f3c47a] lg:min-w-28"
            >
              <Icon name="search" className="size-4" /> Buscar
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
