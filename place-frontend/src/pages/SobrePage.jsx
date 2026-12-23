import { useContato } from "@/components/site/ContatoProvider";
import { NumerosDaPlace, Premiacoes, VideosDoTime } from "@/components/site/home/ProvaSocial";
import { usePageTitle } from "@/hooks/usePageTitle";
import { PERFIL_INSTAGRAM } from "@/lib/provaSocial";
import fotoDoTime from "@/assets/instagram/time-place.webp";

const PILARES = [
  ["Atendimento especializado", "Cada cliente fala com um corretor que conhece o imóvel a fundo."],
  ["Informação clara", "Book, tabela de preços e condições sempre atualizados, sem letra miúda."],
  ["Acompanhamento até as chaves", "Da primeira visita à entrega do imóvel, a gente continua por perto."],
];

export default function SobrePage() {
  usePageTitle("Sobre nós");
  const { abrirContato } = useContato();
  return (
    <main className="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      <div className="grid gap-x-12 gap-y-4 lg:grid-cols-[1.1fr_1fr] lg:items-end">
        <h1 className="text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">Imóveis com gente de verdade ao seu lado</h1>
        <p className="text-[16px] leading-relaxed text-ink-2">
          A Place Brokers é uma imobiliária de alta performance em Recife. Atuamos na Região Metropolitana, em Caruaru e no litoral, com lançamentos de diversas construtoras e imóveis prontos para morar. Cada cliente é atendido por um corretor do nosso time, que ajuda a escolher com segurança.
        </p>
      </div>

      <figure className="mt-8 sm:mt-10">
        <img src={fotoDoTime} alt="Time da Place Brokers reunido em treinamento no escritório" width="1024" height="768" decoding="async" className="aspect-4/3 w-full rounded-3xl object-cover object-[50%_62%] sm:aspect-[2.1]" />
        <figcaption className="mt-2 text-[15px] text-ink-2">O time da Place reunido no escritório.</figcaption>
      </figure>

      <NumerosDaPlace className="mt-10 md:grid-cols-4" />

      <dl className="mt-16 grid gap-x-12 gap-y-7 md:grid-cols-3">
        {PILARES.map(([titulo, texto]) => (
          <div key={titulo}>
            <dt className="text-lg font-bold">{titulo}</dt>
            <dd className="mt-1 text-[16px] leading-relaxed text-ink-2">{texto}</dd>
          </div>
        ))}
      </dl>
      <button type="button" onClick={() => abrirContato(null, "página sobre")} className="mt-8 h-12 rounded-xl bg-gold-gradient px-6 text-[15px] font-semibold text-[#1a1408] transition hover:brightness-105">Fale com um especialista</button>

      <section className="mt-20" aria-label="Prêmios da Place">
        <Premiacoes />
      </section>

      <section className="mt-20" aria-labelledby="titulo-dia-a-dia">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6">
          <h2 id="titulo-dia-a-dia" className="text-xl font-bold tracking-tight sm:text-2xl">O time no dia a dia</h2>
          <a href={PERFIL_INSTAGRAM.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-[15px] font-semibold text-gold underline decoration-[#d6af78] underline-offset-4 hover:decoration-current">Ver mais no Instagram</a>
        </div>
        <VideosDoTime />
      </section>
    </main>
  );
}
