import { useContato } from "@/components/site/ContatoProvider";
import { NumerosDaPlace, Premiacoes, VideosDoTime } from "@/components/site/home/ProvaSocial";
import Reveal from "@/components/site/Reveal";
import { Icon } from "@/components/ui/Icon";
import { usePageTitle } from "@/hooks/usePageTitle";
import { PERFIL_INSTAGRAM } from "@/lib/provaSocial";
import fotoDoTime from "@/assets/instagram/time-place.webp";

export default function SobrePage() {
  usePageTitle("Sobre nós");
  const { abrirContato } = useContato();
  return (
    <main className="pb-claro">
      <div className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 sm:pb-20 sm:pt-16">
      <div className="max-w-[850px]">
        <Reveal atraso={90}>
          <h1 className="font-sans text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">Quem é a Place Brokers</h1>
        </Reveal>
        <Reveal atraso={180}>
        <p className="mt-5 text-base leading-relaxed text-ink-2">
          Somos uma imobiliária de Recife desde 2023. Vendemos lançamentos de várias construtoras e imóveis prontos na Região Metropolitana, em Caruaru e no litoral. Quem atende você é um corretor do nosso time, da primeira conversa até a entrega.
        </p>
        </Reveal>
      </div>

      <div className="mt-12 grid items-center gap-8 md:grid-cols-[1.15fr_1fr]">
        <Reveal>
          <figure className="relative w-full">
            <a href={PERFIL_INSTAGRAM.url} target="_blank" rel="noreferrer" aria-label="Ver o time no Instagram da Place" className="group block overflow-hidden rounded-3xl border border-line transition duration-500 hover:-translate-y-1 hover:border-gold/60 hover:shadow-2xl">
              <img src={fotoDoTime} alt="Time da Place Brokers reunido em treinamento no escritório" width="1024" height="768" loading="lazy" decoding="async" className="animate-kenburns aspect-4/3 w-full object-cover" />
            </a>
            <figcaption className="mt-2 text-center text-xs text-ink-3">O time da Place reunido no escritório.</figcaption>
          </figure>
        </Reveal>
        <Reveal atraso={100}>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">A Place em números</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-2">Toque para conferir a nota no Google, o Instagram e o registro no CRECI.</p>
          <NumerosDaPlace className="mt-5" />
          <a href={PERFIL_INSTAGRAM.url} target="_blank" rel="noreferrer" className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-gold underline-offset-4 hover:underline">
            <Icon name="instagram" className="size-5" /> Acompanhe o dia a dia em @{PERFIL_INSTAGRAM.usuario}
          </a>
        </Reveal>
      </div>

      <section className="mt-14" aria-label="Prêmios da Place">
        <Premiacoes />
      </section>

      <section className="mt-14" aria-labelledby="titulo-dia-a-dia">
        <h2 id="titulo-dia-a-dia" className="mb-4 text-xl font-extrabold tracking-tight sm:text-2xl">O time no dia a dia</h2>
        <VideosDoTime />
      </section>

      <Reveal className="mt-12">
        <button type="button" onClick={() => abrirContato(null, "página sobre")} className="h-14 rounded-full bg-gold-gradient px-8 text-[0.9375rem] font-semibold text-[#1a1408] transition hover:-translate-y-0.5 hover:brightness-110 hover:shadow-lg active:scale-95">Fale com um corretor</button>
      </Reveal>
      </div>
    </main>
  );
}
