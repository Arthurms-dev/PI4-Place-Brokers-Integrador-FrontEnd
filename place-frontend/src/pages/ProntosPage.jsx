import { useEffect, useMemo } from "react";
import { useLocation } from "react-router-dom";
import { useContato } from "@/components/site/ContatoProvider";
import FormularioVenda from "@/components/site/FormularioVenda";
import Reveal from "@/components/site/Reveal";
import { CartaoImovel } from "@/components/site/home/ListaEmpreendimentos";
import { Icon } from "@/components/ui/Icon";
import { useEmpreendimentosPublicos } from "@/data/empreendimentosPublicos";
import { usePageTitle } from "@/hooks/usePageTitle";
import { aplicarMeta, metaPadrao, NOME_SITE } from "@/lib/seo";
import { BUSCA_PRONTOS_E_USADOS, CANAL_PRONTOS_E_USADOS } from "@/lib/prontosEUsados";
import { rolarAteSecao } from "@/lib/rolagem";
import "@/styles/home.css";

const PASSOS_VENDA = [
  ["list", "Você conta como é o imóvel", "Tipo, bairro, tamanho e quanto quer. Leva 1 minuto."],
  ["phone", "Um corretor liga", "Combina a visita e faz a avaliação com base no que está sendo vendido na região."],
  ["star", "A Place prepara o anúncio", "Fotos, descrição e o imóvel aqui no site, com o nosso time oferecendo aos clientes."],
  ["home", "Venda com segurança", "Acompanhamos a proposta, a documentação e o financiamento do comprador até as chaves."],
];

export default function ProntosPage() {
  usePageTitle("Prontos e seminovos");
  const { abrirContato } = useContato();
  const { itens, carregando } = useEmpreendimentosPublicos();
  const prontos = useMemo(() => itens.filter((item) => item.tag === "Pronto"), [itens]);

  useEffect(() => {
    const base = window.location.origin;
    aplicarMeta({
      titulo: `Imóveis prontos e seminovos | ${NOME_SITE}`,
      descricao: "Imóveis prontos para morar e seminovos com a Place Brokers, sem esperar obra. Proprietário? Anuncie o seu e um corretor faz a avaliação sem compromisso.",
      imagem: `${base}/icone-512.png`,
      url: `${base}/prontos`,
    });
    return () => aplicarMeta(metaPadrao(base, "/"));
  }, []);

  const pedirBusca = () => abrirContato(BUSCA_PRONTOS_E_USADOS, CANAL_PRONTOS_E_USADOS);
  const irParaVenda = () => rolarAteSecao("vender");

  // Chegou por "/prontos#vender" (menu "Anuncie seu imóvel" vindo de outra página): desce até o formulário.
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) return undefined;
    const id = hash.slice(1);
    const t = window.setTimeout(() => rolarAteSecao(id), 80);
    return () => window.clearTimeout(t);
  }, [hash]);

  return (
    <main className="pb-claro">
      <section className="mx-auto max-w-7xl px-4 pb-4 pt-10 sm:px-6 sm:pt-16">
        <Reveal atraso={90}>
          <h1 className="max-w-3xl font-sans text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Imóveis prontos para você <span className="pb-texto-ouro">mudar agora</span>
          </h1>
        </Reveal>
        <Reveal atraso={180}>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-2">
            Prontos para morar, sem esperar obra, e seminovos selecionados pelo nosso time, com um corretor da Place do primeiro contato até as chaves.
          </p>
        </Reveal>
        <Reveal atraso={260}>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href="#portfolio" className="inline-flex h-13 items-center gap-2 rounded-full bg-gold-gradient px-6 text-[0.9375rem] font-semibold text-[#1a1408] transition hover:-translate-y-0.5 hover:brightness-110">
              <Icon name="building" className="size-5" /> Ver imóveis prontos
            </a>
            <button type="button" onClick={pedirBusca} className="inline-flex h-13 items-center gap-2 rounded-full border border-gold/60 px-6 text-[0.9375rem] font-semibold text-gold transition hover:-translate-y-0.5 hover:bg-gold/10">
              <Icon name="search" className="size-5" /> Pedir uma busca
            </button>
          </div>
          <p className="mt-4 text-sm text-ink-3">
            É proprietário?{" "}
            <button type="button" onClick={irParaVenda} className="font-semibold text-gold underline underline-offset-4">Anuncie seu imóvel com a Place</button>
          </p>
        </Reveal>
      </section>

      <div>
        <section id="portfolio" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-12 sm:px-6">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-[#0b203b] sm:text-3xl">Prontos para morar</h2>
              <p className="mt-1 text-sm text-[#4a5d74]">
                {carregando ? "Carregando imóveis..." : `${prontos.length} ${prontos.length === 1 ? "imóvel disponível" : "imóveis disponíveis"} agora, com corretor da Place.`}
              </p>
            </div>
          </div>

          {carregando ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
              {[0, 1, 2].map((i) => <div key={i} className="h-80 animate-pulse rounded-[22px] bg-[#e6ecf2]" />)}
            </div>
          ) : prontos.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {prontos.map((p, i) => (
                <CartaoImovel key={p.id} p={p} i={i} onFalar={(item) => abrirContato({ id: item.id, title: item.title, segmento: item.segmento, tag: item.tag }, "página prontos")} />
              ))}
              {/* Com 1 ou 2 imóveis na última linha, o convite ocupa o espaço que sobraria. */}
              {prontos.length % 3 !== 0 && (
                <div className={`flex flex-col justify-end rounded-[22px] bg-[#0b203b] p-6 text-white sm:max-lg:col-span-full sm:p-8 ${prontos.length % 3 === 1 ? "lg:col-span-2" : ""}`}>
                  <Icon name="search" className="mb-auto size-8 text-[#e9ad5a]" />
                  <h3 className="mt-8 text-2xl font-extrabold leading-tight tracking-tight">Não achou o que queria?</h3>
                  <p className="mt-2 max-w-md text-[0.9375rem] leading-relaxed text-white/80">A Place também busca prontos e usados com as imobiliárias parceiras. Conte o que você procura.</p>
                  <button type="button" onClick={pedirBusca} className="mt-5 inline-flex h-12 w-fit items-center rounded-xl bg-gold-gradient px-5 text-sm font-bold text-[#1a1408] transition hover:brightness-110">Pedir uma busca</button>
                </div>
              )}
            </div>
          ) : (
            <p className="rounded-2xl border border-dashed border-[#c99041] bg-[#fff8ee] px-4 py-6 text-center text-sm text-[#3b4f68]">
              Nenhum pronto no momento. Peça uma busca e um corretor procura para você.
            </p>
          )}

          {(carregando || prontos.length % 3 === 0) && <p className="mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-2xl border border-dashed border-[#c99041] bg-[#fff8ee] px-4 py-3 text-center text-sm text-[#3b4f68]">
            Procura algo específico? A Place também busca prontos e usados com as imobiliárias parceiras.
            <button type="button" onClick={pedirBusca} className="min-h-11 rounded-full bg-[#0b203b] px-5 text-sm font-bold text-white transition hover:bg-[#13315a]">
              Pedir uma busca
            </button>
          </p>}
        </section>
      </div>

      <section id="vender" className="mx-auto grid max-w-7xl scroll-mt-24 gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <h2 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">Quer vender o seu imóvel?</h2>
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-2">
            Prontos e seminovos em Recife, na Região Metropolitana, em Caruaru e no litoral. Nosso time já atende quem procura imóvel todos os dias.
          </p>
          <ol className="mt-7 space-y-4">
            {PASSOS_VENDA.map(([icone, titulo, texto], i) => (
              <Reveal as="li" key={titulo} atraso={i * 80}>
                <div className="flex gap-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gold/15 text-gold"><Icon name={icone} className="size-5" /></span>
                  <div>
                    <h3 className="text-[0.9375rem] font-semibold">{i + 1}. {titulo}</h3>
                    <p className="mt-0.5 text-sm leading-relaxed text-ink-2">{texto}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
        <Reveal atraso={120}>
          <div className="rounded-3xl border border-line bg-card p-5 shadow-[0_30px_70px_-45px_rgba(8,21,43,.5)] sm:p-7">
            <h3 className="text-xl font-extrabold tracking-tight">Cadastre o seu imóvel</h3>
            <p className="mb-5 mt-1 text-sm text-ink-2">Avaliação sem custo. Um corretor da Place entra em contato.</p>
            <FormularioVenda />
          </div>
        </Reveal>
      </section>
    </main>
  );
}
