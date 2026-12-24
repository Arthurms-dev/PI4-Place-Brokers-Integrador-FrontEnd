import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { buscarEmpreendimentoPorId, formatarFaixa } from "@/services/empreendimentos";
import { BotaoFavorito } from "./favoritos";
import FormularioContato, { mascarar } from "./FormularioContato";
import GaleriaImovelPremium from "./GaleriaImovelPremium";
import { prepararImagensPublicas } from "@/lib/imagensPublicas";
import { useContato } from "./ContatoProvider";
import { CartaoImovel } from "./home/ListaEmpreendimentos";
import { Etiquetas } from "./home/pecas";
import { linkPublicoDoEmpreendimento } from "@/lib/compartilhar";
import TipologiasPublicas from "./TipologiasPublicas";
import { useAcessoExclusivo } from "@/hooks/useAcessoExclusivo";
import { dadosDoVisitante, esquecerVisitante, FOTOS_LIVRES, prazoCurto } from "@/lib/catalogoHome";
import { AVISO_APROXIMADA, linkGoogleMaps } from "@/lib/localizacao";
import { andamentoParaCliente } from "@/lib/andamentoObra";
import { fatosVisiveis } from "@/lib/fatosMercado";
import { mostraParcela } from "@/lib/precoCatalogo";
import { buscarProcura, registrarEvento } from "@/services/eventos";
import { enviarLead } from "@/services/leadsPublico";
import DadosParaDecidir from "./DadosParaDecidir";
import FichaTecnica from "./FichaTecnica";

function ConteudoExclusivo({ fotosOcultas, plantas, temAndamento, temFatos, onLiberar }) {
  const itens = [
    fotosOcultas > 0 && `+${fotosOcultas} fotos exclusivas`,
    plantas > 0 ? `${plantas} ${plantas === 1 ? "planta" : "plantas"} e implantação` : "Plantas e implantação",
    temAndamento && "Andamento da obra",
    temFatos && "Fatos da região com fonte",
    "Valores e condições do mês",
  ].filter(Boolean);
  return (
    <div className="pb-d-bloqueio relative overflow-hidden rounded-2xl border border-[#e9ad5a]/50 p-5 sm:p-6">
      <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-[#e9ad5a]/15 blur-2xl" aria-hidden="true" />
      <h2 className="text-xl font-extrabold tracking-tight">Veja o empreendimento por completo</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {itens.map((texto) => (
          <li key={texto} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-xs font-semibold">
            <Icon name="lock" className="size-3.5 text-gold" /> {texto}
          </li>
        ))}
      </ul>
      <button type="button" onClick={onLiberar} className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-xl bg-gold-gradient px-5 text-sm font-extrabold text-[#1a1408] transition hover:brightness-110">
        Liberar acesso gratuito <Icon name="arrowRight" className="size-4" />
      </button>
      <p className="mt-2 text-xs text-ink-3">Cadastro rápido. Um especialista te apresenta os valores do mês do jeito que você preferir: numa conversa ou tudo online.</p>
    </div>
  );
}

/**
 * Quem já se cadastrou neste navegador pede as condições do imóvel em 1 clique,
 * com os dados salvos no cadastro (e o mesmo consentimento que deu lá).
 */
function usePedidoRapido(sobre) {
  const [visitante, setVisitante] = useState(dadosDoVisitante);
  const [estado, setEstado] = useState("pronto"); // pronto | enviando | enviado
  const [erro, setErro] = useState("");

  useEffect(() => {
    const atualizar = () => setVisitante(dadosDoVisitante());
    window.addEventListener("pb-acesso-liberado", atualizar);
    return () => window.removeEventListener("pb-acesso-liberado", atualizar);
  }, []);

  async function solicitar() {
    if (!visitante || estado !== "pronto") return;
    setEstado("enviando");
    setErro("");
    try {
      await enviarLead({
        nome: visitante.nome,
        email: visitante.email,
        telefone: visitante.telefone,
        empreendimento: { id: sobre.id, title: sobre.title },
        canal: "detalhe do empreendimento (pedido em 1 clique)",
        consentimento: { novidades: visitante.novidades },
        preferencia: "conversar",
      });
      registrarEvento({ tipo: "contato" });
      setEstado("enviado");
    } catch (e) {
      setErro(e.message || "Não foi possível enviar agora. Tente de novo.");
      setEstado("pronto");
    }
  }

  function usarOutrosDados() {
    esquecerVisitante();
    setVisitante(null);
    setEstado("pronto");
    setErro("");
  }

  return { visitante, estado, erro, solicitar, usarOutrosDados };
}

function ConfirmacaoPedido({ nome, compacta = false }) {
  return (
    <p role="status" className={`flex items-start gap-2 text-ink-2 ${compacta ? "text-xs" : "text-sm"}`}>
      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-emerald-300" aria-hidden="true">✓</span>
      <span>Pedido enviado{nome ? `, ${nome.split(" ")[0]}` : ""}. <strong className="text-ink">Um especialista vai te chamar</strong> com as condições deste imóvel.</span>
    </p>
  );
}

const MiniMapa = lazy(() => import("./MiniMapa"));
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ICONE_DO_DADO = { Quartos: "bedDouble", "Suítes": "bedDouble", Tipo: "home", Garagem: "car", Metragem: "area", Prazo: "calendar" };

function BotaoCompartilhar({ item }) {
  const [copiado, setCopiado] = useState(false);
  async function compartilhar() {
    const url = linkPublicoDoEmpreendimento(item);
    try {
      if (navigator.share) await navigator.share({ title: item.title, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopiado(true);
        setTimeout(() => setCopiado(false), 1800);
      }
    } catch {
      /* a pessoa fechou a janela de compartilhar */
    }
  }
  return (
    <button type="button" onClick={compartilhar} className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-card px-4 text-sm font-semibold transition-colors hover:border-gold">
      <Icon name="share" className="size-4" /> <span aria-live="polite">{copiado ? "Link copiado" : "Compartilhar"}</span>
    </button>
  );
}

function Secao({ titulo, children }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold tracking-tight">{titulo}</h2>
      {children}
    </section>
  );
}

/** Página do imóvel. `semEntrada`: a foto do cartão já cresceu até aqui, então a página não anima de novo. */
export default function ImovelPagina({ item, parecidos = [], onClose, onFalar, semEntrada = false }) {
  const { abrirContato } = useContato();
  const [det, setDet] = useState(null);
  const [erroDetalhes, setErroDetalhes] = useState("");
  // No celular a barra de baixo só mostra o preço depois que o preço da página sai da tela.
  const [precoNaBarra, setPrecoNaBarra] = useState(false);
  const preco = useRef(null);
  useEffect(() => {
    if (!preco.current || typeof IntersectionObserver === "undefined") return undefined;
    const io = new IntersectionObserver(([e]) => setPrecoNaBarra(!e.isIntersecting && e.boundingClientRect.top < 100), { rootMargin: "-80px 0px 0px 0px" });
    io.observe(preco.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (item.origem !== "api") return undefined;
    let ativo = true;
    setErroDetalhes("");
    buscarEmpreendimentoPorId(item.id)
      .then((dados) => { if (ativo) setDet(dados); })
      .catch(() => {
        if (ativo) setErroDetalhes("Não foi possível consultar os detalhes atualizados. Exibindo as informações do catálogo.");
      });
    if (UUID.test(item.id)) registrarEvento({ tipo: "visualizacao_empreendimento", empreendimentoId: item.id });
    return () => {
      ativo = false;
    };
  }, [item]);

  const liberado = useAcessoExclusivo();
  // A capa já aparece no card; a galeria começa por outra foto e a capa vai para o fim.
  const todasImagens = useMemo(() => {
    const galeria = prepararImagensPublicas({ galeria: item.galeria, imagens: det?.imagens, titulo: item.title });
    const capa = prepararImagensPublicas({ capa: item.image, titulo: item.title });
    return [...galeria, ...capa.filter((c) => !galeria.some((g) => g.src === c.src))];
  }, [item, det]);
  const imagens = liberado ? todasImagens : todasImagens.slice(0, FOTOS_LIVRES);
  const fotosOcultas = todasImagens.length - imagens.length;
  const plantas = det?.tipologias ?? item.tipologias ?? [];

  const lat = det?.latitude ?? item.lat;
  const lng = det?.longitude ?? item.lng;
  const aproximada = det ? Boolean(det.localizacao_aproximada) : Boolean(item.localAproximado);
  const lazer = det?.lazer?.length ? det.lazer : item.lazer;
  const descricao = det?.descricao ?? item.description;
  const vagas = det ? formatarFaixa(det.vagas_min, det.vagas_max, "vaga", "vagas") : item.vagasTexto;
  const dados = [
    ["Quartos", item.quartosTexto],
    ["Suítes", item.suitesTexto],
    ["Tipo", item.tipoTexto],
    ["Garagem", vagas],
    ["Metragem", item.area],
    ["Prazo", prazoCurto(item)],
  ].filter(([, valor]) => valor);
  const sobre = { id: item.id, title: item.title, segmento: item.segmento, tag: item.tag };
  const pedido = usePedidoRapido(sobre);
  const umClique = liberado && Boolean(pedido.visitante);
  // Material exclusivo para quem decide sozinho: andamento recente e procura real (só depois do cadastro).
  const andamento = andamentoParaCliente(det);
  const fatos = fatosVisiveis(det);
  // Evolução do "a partir de": só onde o site mostra o preço cheio (no MCMV o que aparece é a parcela).
  const evolucao = det && !mostraParcela(det) ? det.evolucao_preco ?? null : null;
  const [procura, setProcura] = useState(null);
  useEffect(() => {
    if (!liberado || item.origem !== "api" || !UUID.test(item.id)) return undefined;
    let ativo = true;
    buscarProcura(item.id).then((p) => { if (ativo) setProcura(p); }).catch(() => {});
    return () => { ativo = false; };
  }, [liberado, item]);

  const prazo = prazoCurto(item);
  const endereco = [item.bairro, item.city].filter((v) => v && v !== "A confirmar").join(", ");

  return (
    <article aria-label={item.title} className={`pb-claro pb-imovel ${semEntrada ? "" : "animate-fade-in"}`}>
      <div className="mx-auto max-w-7xl px-4 pb-28 pt-4 sm:px-6 lg:pb-16 lg:pt-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <button type="button" onClick={onClose} className="inline-flex h-11 items-center gap-1.5 rounded-full border border-line bg-card pl-3 pr-5 text-sm font-semibold transition-colors hover:border-gold">
            <Icon name="chevronLeft" className="size-5" /> Voltar
          </button>
          <div className="flex items-center gap-2">
            <BotaoCompartilhar item={item} />
            <BotaoFavorito id={item.id} titulo={item.title} />
          </div>
        </div>

        {erroDetalhes && <p role="status" className="mb-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-ink-2">{erroDetalhes}</p>}
        <GaleriaImovelPremium imagens={imagens} titulo={item.title} capa={item.miniatura || item.image} />

        <div className="mt-6 grid gap-10 lg:mt-9 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-14">
          <div className="min-w-0 space-y-9">
            <header className="space-y-3">
              <Etiquetas p={item} comSegmento />
              <h1 className="font-sans text-[1.875rem] font-extrabold leading-[1.12] tracking-[-0.04em] sm:text-[2.75rem]">{item.title}</h1>
              <p className="flex items-start gap-1.5 text-base text-ink-2">
                <Icon name="mapPin" className="mt-1 size-4 shrink-0 text-gold" />
                <span>{endereco}{item.construtora ? <span className="block text-sm">Construtora {item.construtora}</span> : null}</span>
              </p>
              <div ref={preco} className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1 pt-1 lg:hidden">
                <p>
                  <span className="block text-sm text-ink-2">{item.precoRotulo}</span>
                  <b className="text-[1.875rem] font-extrabold leading-tight tracking-[-0.03em]">{item.precoValor}</b>
                </p>
              </div>
            </header>

            {!item.disponivel && (
              <p className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-ink-2">Unidades esgotadas neste lançamento. Fale com um especialista para conhecer opções parecidas.</p>
            )}

            {dados.length > 0 && (
              <dl className={`grid grid-cols-2 gap-x-4 gap-y-5 border-y border-line py-6 ${dados.length === 4 ? "sm:grid-cols-4" : "sm:grid-cols-3"}`}>
                {dados.map(([rotulo, valor]) => (
                  <div key={rotulo} className="relative flex min-h-10 min-w-0 flex-col justify-center pl-[3.25rem]">
                    <dt className="text-xs text-ink-2">
                      <span className="absolute left-0 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-xl bg-[#e9ad5a]/20 text-gold"><Icon name={ICONE_DO_DADO[rotulo]} className="size-5" /></span>
                      {rotulo}
                    </dt>
                    <dd className="text-[0.9375rem] font-bold leading-snug">{valor}</dd>
                  </div>
                ))}
              </dl>
            )}

            {descricao && <Secao titulo="Sobre o empreendimento"><p className="max-w-[68ch] text-base leading-relaxed text-ink-2">{descricao}</p></Secao>}

            {liberado
              ? <><TipologiasPublicas tipologias={plantas} /><DadosParaDecidir andamento={andamento} procura={procura} evolucao={evolucao} fatos={fatos} /></>
              : <ConteudoExclusivo fotosOcultas={fotosOcultas} plantas={plantas.length} temAndamento={Boolean(andamento)} temFatos={fatos.length > 0} onLiberar={() => abrirContato(sobre, "material exclusivo do empreendimento")} />}

            {lazer?.length > 0 && (
              <Secao titulo="Lazer e diferenciais">
                <ul className="grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
                  {lazer.map((l) => (
                    <li key={l} className="flex items-start gap-2.5 text-[0.9375rem]"><Icon name="check" className="mt-0.5 size-4.5 shrink-0 text-gold" /> {l}</li>
                  ))}
                </ul>
              </Secao>
            )}

            <FichaTecnica empreendimento={det} />

            {lat != null && lng != null && (
              <Secao titulo="Localização">
                <div className="h-72 overflow-hidden rounded-2xl border border-line sm:h-96">
                  <Suspense fallback={<div className="grid size-full place-items-center text-sm text-ink-3">Carregando mapa…</div>}>
                    <MiniMapa lat={lat} lng={lng} />
                  </Suspense>
                </div>
                {aproximada && <p className="text-sm text-ink-2">{AVISO_APROXIMADA}</p>}
                <a href={linkGoogleMaps({ nome: item.title, endereco: det?.endereco, bairro: item.bairro, cidade: item.cidade, uf: det?.uf ?? item.uf, latitude: lat, longitude: lng, aproximada })} target="_blank" rel="noreferrer" className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-line bg-card text-sm font-semibold transition-colors hover:border-gold sm:w-fit sm:px-6">
                  <Icon name="mapPin" className="size-4 text-gold" /> Ver no Google Maps
                </a>
              </Secao>
            )}

            <p className="max-w-[80ch] text-xs leading-relaxed text-ink-3">Imagens de apresentação do empreendimento. Acabamentos, tipologia, condições e disponibilidade variam conforme a unidade: confirme com um especialista.</p>
          </div>

          <aside className="hidden lg:block">
            <div className="sticky top-24 space-y-5 rounded-3xl border border-line bg-card p-6 shadow-[0_24px_60px_-34px_rgba(8,21,43,.45)]">
              <div className="border-b border-line pb-5">
                <p className="text-sm text-ink-2">{item.precoRotulo}</p>
                <p className="text-[2.125rem] font-extrabold leading-tight tracking-[-0.035em]">{item.precoValor}</p>
                {prazo && <p className="mt-1 text-sm text-ink-2">Entrega: <strong className="font-semibold text-ink">{prazo}</strong></p>}
              </div>
              {umClique ? (
                <div className="space-y-3">
                  <h2 className="text-lg font-bold tracking-tight">Quer as condições deste imóvel?</h2>
                  {pedido.estado === "enviado" ? <ConfirmacaoPedido nome={pedido.visitante.nome} /> : (
                    <>
                      <button type="button" onClick={pedido.solicitar} disabled={pedido.estado === "enviando"}
                        className="h-12 w-full rounded-xl bg-gold-gradient text-sm font-bold text-[#1a1408] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60">
                        {pedido.estado === "enviando" ? "Enviando..." : "Solicitar condições deste imóvel"}
                      </button>
                      {pedido.erro && <p role="alert" className="text-xs text-danger">{pedido.erro}</p>}
                      <p className="text-xs leading-relaxed text-ink-3">
                        Vamos usar os dados do seu cadastro: {pedido.visitante.nome}, {mascarar(pedido.visitante.telefone)}.{" "}
                        <button type="button" onClick={pedido.usarOutrosDados} className="text-gold underline underline-offset-2">Usar outros dados</button>
                      </p>
                    </>
                  )}
                </div>
              ) : (
                <div>
                  <h2 className="mb-4 text-lg font-bold tracking-tight">Fale com um especialista</h2>
                  <FormularioContato empreendimento={sobre} canal="detalhe do empreendimento" />
                </div>
              )}
            </div>
          </aside>
        </div>

        {parecidos.length > 0 && (
          <section aria-labelledby="titulo-parecidos" className="mt-14 border-t border-line pt-10">
            <h2 id="titulo-parecidos" className="text-2xl font-extrabold tracking-tight">Parecidos com este</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {parecidos.map((p, i) => <CartaoImovel key={p.id} p={p} i={i} onFalar={onFalar} />)}
            </div>
          </section>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-line bg-card/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-12px_30px_-18px_rgba(8,21,43,.4)] backdrop-blur lg:hidden">
        {precoNaBarra && (
          <div className="animate-fade-in min-w-0 flex-1">
            <p className="truncate text-xs text-ink-2">{item.precoRotulo}</p>
            <p className="truncate text-lg font-extrabold tracking-tight">{item.precoValor}</p>
          </div>
        )}
        {umClique && pedido.estado === "enviado" ? (
          <div className="min-w-0 flex-1"><ConfirmacaoPedido compacta /></div>
        ) : umClique ? (
          <div className="flex flex-1 flex-col items-stretch gap-1">
            <button type="button" onClick={pedido.solicitar} disabled={pedido.estado === "enviando"}
              className="min-h-12 rounded-xl bg-gold-gradient px-4 text-sm font-bold text-[#1a1408] disabled:opacity-60 sm:px-6">
              {pedido.estado === "enviando" ? "Enviando..." : "Solicitar condições"}
            </button>
            {pedido.erro && <span role="alert" className="text-xs text-danger">{pedido.erro}</span>}
            <button type="button" onClick={() => { pedido.usarOutrosDados(); abrirContato(sobre, "detalhe do empreendimento"); }} className="inline-flex min-h-11 items-center justify-center text-xs text-ink-2 underline underline-offset-2">
              Usar outros dados
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => abrirContato(sobre, "detalhe do empreendimento")} className="inline-flex min-h-12 min-w-0 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gold-gradient px-4 text-[0.9375rem] font-bold text-[#1a1408]">
            <Icon name="messageCircle" className="size-5" /> {precoNaBarra ? "Falar agora" : "Falar com um especialista"}
          </button>
        )}
      </div>
    </article>
  );
}
