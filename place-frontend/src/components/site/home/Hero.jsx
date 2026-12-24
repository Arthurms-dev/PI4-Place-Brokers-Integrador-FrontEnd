import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import LogoHero from "./LogoHero";
import pinoPlace from "@/assets/logo-pino.svg";
import { ETAPAS_HOME, PRAZOS_HOME, numerosDoCatalogo, opcoesDeFaixa } from "@/lib/catalogoHome";
import { abrirImovel } from "@/lib/transicao";

const campo =
  "h-12 w-full min-w-0 rounded-xl border border-[#d5dce6] bg-[#fff] px-3.5 text-sm text-[#102843] shadow-sm outline-none transition-[border-color,box-shadow] focus:border-[#c99041] focus:shadow-[0_0_0_3px_rgba(233,173,90,.15)]";
const rotulo = "mb-1 block text-xs font-semibold text-[#51657d]";

export default function Hero({ itens, filtros, onFiltros, sugestoes, cidades, onBuscar }) {
  const [comErro, setComErro] = useState([]);
  const [indice, setIndice] = useState(0);
  const [saindo, setSaindo] = useState(null);
  const [parado, setParado] = useState(false);
  const navigate = useNavigate();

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

  const proxima = fotos[(indiceAtual + 1) % Math.max(fotos.length, 1)];
  // A próxima foto já chega baixada, e a que sai fica por baixo: a troca não pisca.
  useEffect(() => {
    if (proxima?.image) new Image().src = proxima.image;
  }, [proxima?.image]);
  const trocar = (posicao) => {
    if (posicao === indiceAtual) return;
    setSaindo(destaque);
    setIndice(posicao);
  };

  return (
    <section className="pb-c-hero relative isolate overflow-hidden" aria-labelledby="pb-home-hero-title">
      <div className="mx-auto max-w-7xl px-4 pb-10 pt-6 sm:px-6 lg:pb-14 lg:pt-6">
        <div className="grid items-center gap-8 lg:grid-cols-[.8fr_1.2fr] lg:items-stretch lg:gap-12">
          <div className="pb-c-hero-copy relative z-10 py-4 lg:py-6">
            {/* No celular o logo fica menor (o header já mostra o logo ao rolar) para a busca e o destaque caberem na primeira tela. */}
            <LogoHero className="max-w-[168px] sm:max-w-[400px] lg:max-w-[440px]" />

            <h1
              id="pb-home-hero-title"
              className="mt-7 max-w-[540px] font-sans text-[clamp(2.1rem,3.3vw,3.2rem)] font-extrabold leading-[1.08] tracking-[-.05em] text-[#0b203b]"
            >
              Seu próximo lugar <span className="text-[#bd8741]">é com a Place.</span>
            </h1>

            <p className="mt-5 max-w-[470px] text-[0.9375rem] leading-7 text-[#526780] sm:text-[1.0625rem]">
              Do primeiro apê com parcelas que cabem no bolso ao alto padrão: os lançamentos das melhores construtoras, com quem conhece cada detalhe.
            </p>

            {numeros.empreendimentos > 0 && (
              <ul className="pb-c-numeros mt-6 flex flex-wrap gap-x-6 gap-y-2" aria-label="O catálogo em números">
                <li><strong>{numeros.empreendimentos}</strong> empreendimentos</li>
                {numeros.construtoras > 1 && <li><strong>{numeros.construtoras}</strong> construtoras</li>}
                {numeros.menorParcela != null && <li>parcelas a partir de <strong>R$ {numeros.menorParcela}</strong></li>}
              </ul>
            )}

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <button
                onClick={() => onBuscar()}
                type="button"
                className="pb-c-primary inline-flex min-h-12 items-center gap-2 rounded-full bg-[#0c2846] px-6 text-sm font-bold text-white shadow-lg transition-colors hover:bg-[#163c61]"
              >
                Explorar imóveis <Icon name="arrowRight" className="size-4" />
              </button>
              <a href="#acesso-exclusivo" className="inline-flex min-h-11 items-center text-sm font-semibold text-[#9a6a2c] underline-offset-4 hover:underline">
                Ver plantas e tabelas
              </a>
            </div>
          </div>

          <div className="pb-c-hero-visual relative min-w-0 lg:py-6">
            <div className="pb-c-photo relative h-[320px] overflow-hidden rounded-[26px] bg-[#1a334f] shadow-[0_25px_65px_-30px_rgba(8,21,43,.46)] sm:h-[440px] lg:h-full">
              {destaque && saindo && saindo.id !== destaque.id && (
                <img src={saindo.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
              )}
              {destaque ? (
                <img
                  key={destaque.id}
                  src={destaque.image}
                  alt={`Imagem do empreendimento ${destaque.title}`}
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  onError={() => setComErro((atual) => (atual.includes(destaque.id) ? atual : [...atual, destaque.id]))}
                  // A miniatura aparece na hora e a foto grande entra por cima.
                  style={destaque.miniatura ? { backgroundImage: `url("${destaque.miniatura}")` } : undefined}
                  className="pb-c-photo-image absolute inset-0 h-full w-full bg-cover bg-center object-cover"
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
                    <p className="text-xs font-bold uppercase tracking-[.19em] text-[#eec37e]">Place Brokers</p>
                    <p className="mt-1 text-lg font-extrabold text-white sm:text-xl">Separando os melhores destaques</p>
                    <span className="pb-hero-fundo-barra mt-3 block h-1 w-40 overflow-hidden rounded-full bg-white/15" />
                  </div>
                </div>
              )}

              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06162a]/85 via-[#06162a]/10 to-transparent" />

              {destaque && (
                <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-3 text-white sm:bottom-7 sm:left-7 sm:right-7">
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-[.19em] text-[#eec37e]">EM DESTAQUE</p>
                    <h2 className="mt-1 text-xl font-extrabold sm:text-[28px]">{destaque.title}</h2>
                    <p className="mt-1 text-sm text-white/85 sm:text-[0.9375rem]">
                      {[destaque.bairro, destaque.city].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    {destaqueTemValor && (
                      <p className="text-sm leading-tight text-white/80 sm:text-right">
                        {destaque.precoRotulo}
                        <strong className="block text-[20px] font-extrabold text-white sm:text-[24px]">{destaque.precoValor}</strong>
                      </p>
                    )}
                    <Link
                      to={`/imoveis/${destaque.id}`}
                      onClick={(e) => abrirImovel(e, navigate, e.currentTarget.closest(".pb-c-photo").querySelector(".pb-c-photo-image"))}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/45 bg-white/20 px-5 text-sm font-bold text-white backdrop-blur-md hover:bg-white/30"
                    >
                      Conhecer <Icon name="arrowRight" className="size-4" />
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {fotos.length > 1 && (
              <div className="absolute right-2 top-2 flex px-1 lg:right-3 lg:top-9">
                {/* Cada bolinha tem área de toque de 44 px; o fundo escuro fica com a altura de antes. */}
                <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-6 -translate-y-1/2 rounded-full bg-[#08152b]/70 backdrop-blur" />
                {fotos.map((foto, posicao) => (
                  <button
                    key={foto.id}
                    type="button"
                    aria-label={`Mostrar ${foto.title}`}
                    aria-current={posicao === indiceAtual ? "true" : undefined}
                    onClick={() => { setParado(true); trocar(posicao); }}
                    className="group relative grid size-11 place-items-center"
                  >
                    {/* A barra enche e chama a próxima foto; com o mouse em cima, ela espera. */}
                    <span aria-hidden="true" className={`h-1.5 overflow-hidden rounded-full transition-[width,background] duration-300 ${
                      posicao === indiceAtual ? "w-8 bg-white/30" : "w-1.5 bg-white/55 group-hover:bg-white"
                    }`}>
                      {posicao === indiceAtual && (
                        <span onAnimationEnd={() => trocar((indiceAtual + 1) % fotos.length)} className={`pb-c-relogio block h-full rounded-full bg-[#e9ad5a] ${parado ? "pb-c-relogio-parado" : ""}`} />
                      )}
                    </span>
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
          className="pb-c-search mt-7 rounded-[22px] border border-[#d8e1e9] bg-white p-4 shadow-[0_15px_55px_-30px_rgba(13,37,62,.28)] sm:p-5 lg:mt-3"
        >
          {/* O perfil (MCMV, médio, alto, litoral) já está na vitrine de segmentos e na barra fixa da lista. */}
          <h2 className="mb-3 text-[0.9375rem] font-bold text-[#102843]">Encontre o imóvel certo</h2>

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

        {cidades.length > 0 && (
          <div className="pb-c-cities mt-4 flex flex-wrap items-center gap-2 text-[#536881]">
            <span className="text-xs">Populares:</span>
            {cidades.slice(0, 5).map((cidade) => (
              <button
                key={cidade}
                type="button"
                onClick={() => onBuscar({ ...filtros, texto: cidade })}
                className="inline-flex min-h-11 items-center rounded-full border border-[#cdd8e3] bg-white/80 px-3.5 text-sm hover:border-[#be8b43] hover:text-[#986827]"
              >
                {cidade}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
