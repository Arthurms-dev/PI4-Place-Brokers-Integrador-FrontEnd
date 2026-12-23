import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import LogoHero from "./LogoHero";
import pinoPlace from "@/assets/logo-pino.svg";
import { ETAPAS_HOME, PRAZOS_HOME, numerosDoCatalogo, opcoesDeFaixa } from "@/lib/catalogoHome";

const campo =
  "h-12 w-full min-w-0 rounded-xl border border-[#d5dce6] bg-[#fff] px-3.5 text-sm text-[#102843] outline-none transition-[border-color,box-shadow] focus:border-[#c99041] focus:shadow-[0_0_0_3px_rgba(233,173,90,.15)]";
const rotulo = "mb-1 block text-sm font-semibold text-[#51657d]";

export default function Hero({ itens, filtros, onFiltros, sugestoes, onBuscar }) {
  const [comErro, setComErro] = useState([]);
  const [indice, setIndice] = useState(0);

  const fotos = itens.filter((item) => item.image && !comErro.includes(item.id)).slice(0, 5);
  const indiceAtual = indice % Math.max(fotos.length, 1);
  const destaque = fotos[indiceAtual];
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
      <div className="mx-auto max-w-7xl px-4 pb-10 pt-6 sm:px-6 lg:pb-14 lg:pt-6">
        <div className="grid items-center gap-8 lg:grid-cols-[.85fr_1.15fr] lg:gap-12">
          <div className="pb-c-hero-copy relative z-10 py-4 lg:py-6">
            {/* No celular o logo fica menor (o header já mostra o logo ao rolar) para a busca e o destaque caberem na primeira tela. */}
            <LogoHero className="max-w-[168px] sm:max-w-[400px] lg:max-w-[440px]" />

            <h1
              id="pb-home-hero-title"
              className="mt-7 max-w-[540px] font-sans text-[clamp(2.1rem,3.3vw,3.2rem)] font-extrabold leading-[1.1] tracking-[-.03em] text-[#0b203b]"
            >
              Seu próximo lugar é com a Place.
            </h1>

            <p className="mt-5 max-w-[470px] text-[15px] leading-7 text-[#526780] sm:text-[17px]">
              Do primeiro apê com parcelas que cabem no bolso ao alto padrão: os lançamentos das melhores construtoras, com quem conhece cada detalhe.
            </p>

            {numeros.empreendimentos > 1 && (
              <p className="pb-c-numeros mt-4 text-[15px] font-semibold text-[#0b203b]">
                {numeros.empreendimentos} empreendimentos{numeros.construtoras > 1 ? ` de ${numeros.construtoras} construtoras` : ""}{numeros.menorParcela != null ? `, com parcelas a partir de R$\u00a0${numeros.menorParcela}` : ""}.
              </p>
            )}
          </div>

          <div className="pb-c-hero-visual relative min-w-0">
            <div className="pb-c-photo relative h-[320px] overflow-hidden rounded-3xl bg-[#0b203b] sm:h-[420px] lg:h-[400px]">
              {destaque ? (
                <img
                  key={destaque.id}
                  src={destaque.image}
                  alt={`Imagem do empreendimento ${destaque.title}`}
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  onError={() => setComErro((atual) => (atual.includes(destaque.id) ? atual : [...atual, destaque.id]))}
                  className="pb-c-photo-image absolute inset-0 h-full w-full object-cover"
                />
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

            {/* A legenda fica embaixo da foto, como em anúncio impresso: a foto aparece inteira e o texto é sempre legível. */}
            {destaque && (
              <Link to={`/imoveis/${destaque.id}`} className="group mt-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-1 rounded-xl text-[#0b203b]">
                <span className="min-w-0">
                  <b className="block text-xl font-bold tracking-tight underline decoration-transparent underline-offset-4 group-hover:decoration-[#c99041]">{destaque.title}</b>
                  <span className="block text-[15px] text-[#516783]">{[destaque.bairro, destaque.city].filter(Boolean).join(", ")}</span>
                </span>
                {destaqueTemValor && (
                  <span className="text-[15px] text-[#516783] sm:text-right">
                    {destaque.precoRotulo} <b className="text-xl font-bold tracking-tight text-[#0b203b] sm:block">{destaque.precoValor}</b>
                  </span>
                )}
              </Link>
            )}

            {fotos.length > 1 && (
              <div className="mt-3 flex gap-2">
                {fotos.map((foto, posicao) => (
                  <button
                    key={foto.id}
                    type="button"
                    aria-label={`Mostrar ${foto.title}`}
                    aria-current={posicao === indiceAtual ? "true" : undefined}
                    onClick={() => setIndice(posicao)}
                    className={`h-14 min-w-0 flex-1 overflow-hidden rounded-xl transition-opacity sm:h-16 ${posicao === indiceAtual ? "outline-2 outline-offset-2 outline-[#0b203b]" : "opacity-60 hover:opacity-100"}`}
                  >
                    <img src={foto.miniatura || foto.image} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
                  </button>
                ))}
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
          className="pb-c-search mt-7 rounded-3xl bg-white p-4 sm:p-5 lg:mt-10"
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
