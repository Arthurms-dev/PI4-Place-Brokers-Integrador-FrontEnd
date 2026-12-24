import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useContato } from "@/components/site/ContatoProvider";
import ImovelPagina from "@/components/site/ImovelPagina";
import AcessoExclusivo from "@/components/site/home/AcessoExclusivo";
import Cidades from "@/components/site/home/Cidades";
import Hero from "@/components/site/home/Hero";
import ListaEmpreendimentos from "@/components/site/home/ListaEmpreendimentos";
import ProvaSocial from "@/components/site/home/ProvaSocial";
import SegmentosVitrine from "@/components/site/home/SegmentosVitrine";
import "@/styles/home.css";
import { fecharImovel } from "@/lib/transicao";

import { useEmpreendimentosPublicos } from "@/data/empreendimentosPublicos";
import { aplicarMeta, metaPadrao, NOME_SITE } from "@/lib/seo";
import { FILTROS_VAZIOS, PRAZOS_HOME, SEGMENTOS_HOME, filtrarCatalogo, imoveisParecidos, opcoesDeFaixa } from "@/lib/catalogoHome";
import { BUSCA_PRONTOS_E_USADOS, CANAL_PRONTOS_E_USADOS } from "@/lib/prontosEUsados";
import { registrarEvento } from "@/services/eventos";
import { rolarAteSecao } from "@/lib/rolagem";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const irPara = (id) => rolarAteSecao(id);

export default function HomePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { abrirContato } = useContato();
  const { itens, carregando, origem, erro } = useEmpreendimentosPublicos();
  const [filtros, setFiltros] = useState(FILTROS_VAZIOS);

  const aberto = id ? itens.find((item) => item.id === id) ?? null : null;

  // Título e tags de prévia de cada empreendimento (Google lê depois de rodar o JavaScript;
  // WhatsApp e redes sociais usam a função /api/previa da Vercel).
  useEffect(() => {
    const base = window.location.origin;
    if (!aberto) {
      aplicarMeta(metaPadrao(base, "/"));
      return;
    }
    const local = [aberto.bairro, aberto.city].filter(Boolean).join(", ");
    aplicarMeta({
      titulo: `${aberto.title}${aberto.cidade ? ` — ${aberto.cidade}` : ""} | ${NOME_SITE}`,
      descricao: [`${aberto.title}${local ? ` em ${local}` : ""}.`, aberto.preco !== "Sob consulta" ? `${aberto.preco}.` : null, aberto.prazo ? `${aberto.prazo}.` : null, "Fotos, localização e atendimento com especialista da Place Brokers."].filter(Boolean).join(" "),
      imagem: aberto.miniatura || aberto.image || `${base}/icone-512.png`,
      url: `${base}/imoveis/${aberto.id}`,
    });
  }, [aberto]);
  useEffect(() => () => aplicarMeta(metaPadrao(window.location.origin, "/")), []);

  useEffect(() => {
    registrarEvento({ tipo: "visualizacao_site" });
  }, []);

  useEffect(() => {
    // Endereço antigo do WordPress (/imoveis/casa-em-rua-publica/): leva para os prontos para morar.
    if (id && !UUID.test(id)) {
      navigate("/prontos", { replace: true });
      return;
    }
    if (id && !carregando && !erro && !aberto) navigate("/", { replace: true });
  }, [id, carregando, erro, aberto, navigate]);

  // Veio de outra página pelo menu ("Lançamentos", "Cidades"): rola só depois que o catálogo carregou,
  // senão a seção ainda muda de lugar quando os imóveis aparecem.
  useEffect(() => {
    const alvo = location.state?.rolar;
    if (!alvo || carregando) return undefined;
    const temporizador = window.setTimeout(() => irPara(alvo), 60);
    return () => window.clearTimeout(temporizador);
  }, [location.state, carregando]);

  // A home continua montada (só escondida) enquanto o imóvel está aberto: ao voltar, filtros e posição são os mesmos.
  // Quem chega direto pelo link do anúncio não carrega a home à toa.
  const [homeUsada, setHomeUsada] = useState(!id);
  if (!id && !homeUsada) setHomeUsada(true);
  const posicaoDaHome = useRef(0);
  useLayoutEffect(() => {
    if (id) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      return undefined;
    }
    if (posicaoDaHome.current) window.scrollTo({ top: posicaoDaHome.current, left: 0, behavior: "instant" });
    const guardar = () => { posicaoDaHome.current = window.scrollY; };
    window.addEventListener("scroll", guardar, { passive: true });
    return () => window.removeEventListener("scroll", guardar);
  }, [id]);

  // Aberto por um cartão do site: volta para onde a pessoa estava. Pelo link direto: vai para a home.
  const veioDoSite = location.state?.comFoto !== undefined;
  const fechar = useCallback(() => fecharImovel(() => (veioDoSite ? navigate(-1) : navigate("/"))), [navigate, veioDoSite]);
  const falar = useCallback(
    (item, canal = "home") => abrirContato(item ? { id: item.id, title: item.title, segmento: item.segmento, tag: item.tag } : null, canal),
    [abrirContato]
  );

  const pedirUsado = useCallback(() => abrirContato(BUSCA_PRONTOS_E_USADOS, CANAL_PRONTOS_E_USADOS), [abrirContato]);

  const buscar = useCallback((novos) => {
    if (novos) setFiltros(novos);
    window.setTimeout(() => irPara("lista"), 60);
  }, []);

  const escolherSegmento = useCallback(
    (segmento, rolar = false) => {
      setFiltros((atual) => ({ ...atual, segmento, faixa: "" }));
      if (rolar) window.setTimeout(() => irPara("lista"), 60);
    },
    []
  );

  const destaques = useMemo(
    () => [...itens].sort((a, b) => Number(b.destaque) - Number(a.destaque) || (b.galeria?.length ?? 0) - (a.galeria?.length ?? 0)),
    [itens]
  );

  const sugestoes = useMemo(() => {
    const valores = [
      ...itens.map((item) => item.cidade),
      ...itens.map((item) => item.bairro),
      ...itens.map((item) => item.title),
      ...itens.map((item) => item.construtora),
    ];
    return [...new Set(valores.filter((v) => v && v !== "A confirmar"))];
  }, [itens]);

  const cidades = useMemo(() => {
    const contagem = new Map();
    for (const item of itens) if (item.cidade) contagem.set(item.cidade, (contagem.get(item.cidade) ?? 0) + 1);
    return [...contagem.entries()].sort((a, b) => b[1] - a[1]).map(([cidade]) => cidade);
  }, [itens]);

  const filtrados = useMemo(() => filtrarCatalogo(itens, filtros), [itens, filtros]);

  const parecidos = useMemo(() => (aberto ? imoveisParecidos(itens, aberto) : []), [itens, aberto]);

  const chips = [
    filtros.texto && ["texto", `“${filtros.texto}”`],
    filtros.segmento && ["segmento", SEGMENTOS_HOME.find((s) => s.id === filtros.segmento)?.rotulo],
    filtros.tag && ["tag", filtros.tag === "Pronto" ? "Pronto para morar" : filtros.tag],
    filtros.prazo && ["prazo", PRAZOS_HOME.find((p) => p.valor === filtros.prazo)?.rotulo],
    filtros.faixa && ["faixa", opcoesDeFaixa(filtros.segmento).find((o) => o.valor === filtros.faixa)?.rotulo],
    filtros.quartos && ["quartos", `${filtros.quartos}+ quartos`],
  ].filter(Boolean);

  return (
    <main>
      {erro && (
        <p role="alert" className="mx-auto max-w-7xl px-4 py-3 text-sm text-red-300 sm:px-6">
          {erro} Verifique o back-end e tente recarregar a página.
        </p>
      )}
      {origem === "mock" && (
        <p role="status" className="bg-amber-100 px-4 py-2 text-center text-sm font-semibold text-amber-950">
          Modo demonstração: imóveis fictícios.
        </p>
      )}

      {id && !aberto && !erro && (
        <div role="status" aria-label="Carregando imóvel" className="pb-claro">
          <div className="mx-auto min-h-screen max-w-7xl px-4 pt-20 sm:px-6">
            <div className="aspect-[4/3] animate-pulse rounded-2xl bg-[#dde5ee] sm:aspect-auto sm:h-[60vh]" />
            <div className="mt-8 h-10 w-2/3 max-w-lg animate-pulse rounded-xl bg-[#dde5ee]" />
          </div>
        </div>
      )}
      {aberto && <ImovelPagina key={aberto.id} item={aberto} parecidos={parecidos} onClose={fechar} onFalar={(item) => falar(item, "parecidos com o imóvel")} semEntrada={Boolean(location.state?.comFoto)} />}

      {homeUsada && (
      <div hidden={Boolean(id)}>
      <Hero itens={destaques} filtros={filtros} onFiltros={setFiltros} sugestoes={sugestoes} cidades={cidades} onBuscar={buscar} />

      <div className="pb-home-clara">
        <SegmentosVitrine
          itens={itens}
          ativo={filtros.segmento}
          onEscolher={(segmento) => escolherSegmento(segmento, true)}
          onPronto={() => navigate("/prontos")}
          onBuscarUsado={pedirUsado}
        />

        <ListaEmpreendimentos
          itens={filtrados}
          carregando={carregando}
          chips={chips}
          segmento={filtros.segmento}
          segmentosDisponiveis={[...new Set(itens.map((item) => item.segmento).filter(Boolean))]}
          onSegmento={(segmento) => escolherSegmento(segmento)}
          onRemoverChip={(campo) =>
            setFiltros((atual) => ({ ...atual, [campo]: "", ...(campo === "segmento" ? { faixa: "" } : {}) }))
          }
          onLimpar={() => setFiltros(FILTROS_VAZIOS)}
          onFalar={(item) => falar(item, "lista da home")}
        />

        {filtros.tag === "Pronto" && !carregando && (
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-2xl border border-dashed border-[#c99041] bg-[#fff8ee] px-4 py-3 text-center text-sm text-[#3b4f68]">
              Não achou o que queria? Também buscamos usados e prontos com as imobiliárias parceiras.
              <button type="button" onClick={pedirUsado} className="min-h-11 rounded-full bg-[#0b203b] px-5 text-sm font-bold text-white transition hover:bg-[#13315a]">
                Pedir uma busca
              </button>
            </p>
          </div>
        )}

        <AcessoExclusivo opcoes={itens} />

        <Cidades itens={itens} ativa={filtros.texto} onEscolher={(cidade) => buscar({ ...filtros, texto: cidade })} />
        <ProvaSocial />
      </div>

      </div>
      )}
    </main>
  );
}
