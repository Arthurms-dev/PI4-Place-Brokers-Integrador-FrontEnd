import { useContato } from "@/components/site/ContatoProvider";
import { NumerosDaPlace, Premiacoes, VideosDoTime } from "@/components/site/home/ProvaSocial";
import { Icon } from "@/components/ui/Icon";
import { usePageTitle } from "@/hooks/usePageTitle";
import { PERFIL_INSTAGRAM } from "@/lib/provaSocial";
import fotoDoTime from "@/assets/instagram/time-place.webp";

const PILARES = [
  ["messageCircle", "Atendimento especializado", "Cada cliente fala com um corretor que conhece o imóvel a fundo."],
  ["book", "Informação clara", "Book, tabela de preços e condições sempre atualizados, sem letra miúda."],
  ["building", "Acompanhamento até as chaves", "Da primeira visita à entrega do imóvel, a gente continua por perto."],
];

export default function SobrePage() {
  usePageTitle("Sobre nós");
  const { abrirContato } = useContato();
  return (
    <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
      <div className="max-w-[850px]">
        <div>
        </div>
        <div>
          <h1 className="mt-3 font-sans text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">Imóveis com gente de verdade ao seu lado</h1>
        </div>
        <div>
        <p className="mt-5 text-[16px] leading-relaxed text-ink-2">
          A Place Brokers é uma imobiliária de alta performance em Recife. Atuamos na Região Metropolitana, em Caruaru e no litoral, com lançamentos de diversas construtoras e imóveis prontos para morar. Cada cliente é atendido por um corretor do nosso time, que ajuda a escolher com segurança.
        </p>
        </div>
      </div>

      <div className="mt-12 grid items-center gap-8 md:grid-cols-[1.15fr_1fr]">
        <div>
          <figure className="relative w-full">
            <a href={PERFIL_INSTAGRAM.url} target="_blank" rel="noreferrer" aria-label="Ver o time no Instagram da Place" className="group block overflow-hidden rounded-3xl border border-line transition duration-500 hover:-translate-y-1 hover:border-gold/60 hover:shadow-2xl">
              <img src={fotoDoTime} alt="Time da Place Brokers reunido em treinamento no escritório" width="1024" height="768" loading="lazy" decoding="async" className="aspect-4/3 w-full object-cover" />
            </a>
            <figcaption className="mt-2 text-center text-sm text-ink-3">O time da Place reunido no escritório.</figcaption>
          </figure>
        </div>
        <div>
          <h2 className="text-2xl font-semibold sm:text-3xl">A Place em números</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-2">Dados que você mesmo pode conferir: a nota no Google, o nosso Instagram e o registro no CRECI.</p>
          <NumerosDaPlace className="mt-5" />
          <a href={PERFIL_INSTAGRAM.url} target="_blank" rel="noreferrer" className="mt-5 inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-gold underline-offset-4 hover:underline">
            <Icon name="instagram" className="size-5" /> Acompanhe o dia a dia em @{PERFIL_INSTAGRAM.usuario}
          </a>
        </div>
      </div>

      <section className="mt-14" aria-label="Prêmios da Place">
        <Premiacoes />
      </section>

      <section className="mt-14" aria-labelledby="titulo-dia-a-dia">
        <h2 id="titulo-dia-a-dia" className="mb-4 text-xl font-semibold sm:text-2xl">O time no dia a dia</h2>
        <VideosDoTime />
      </section>

      <div className="mt-14 grid gap-4 sm:grid-cols-3">
        {PILARES.map(([icone, titulo, texto], i) => (
          <div key={titulo}>
            <div className="group h-full rounded-2xl border border-line bg-card p-6 transition duration-300 hover:-translate-y-1 hover:border-gold/50 hover:shadow-xl">
              <span className="grid size-12 place-items-center rounded-xl bg-gold/15 text-gold transition duration-300 group-hover:-rotate-6 group-hover:scale-110 group-hover:bg-gold/25"><Icon name={icone} className="size-6" /></span>
              <h2 className="mt-4 text-lg font-semibold">{titulo}</h2>
              <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">{texto}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-12">
        <button type="button" onClick={() => abrirContato(null, "página sobre")} className="h-14 rounded-full bg-gold-gradient px-8 text-[15px] font-semibold text-[#1a1408] transition hover:-translate-y-0.5 hover:brightness-110 hover:shadow-lg active:scale-95">Fale com um especialista</button>
      </div>
    </main>
  );
}
