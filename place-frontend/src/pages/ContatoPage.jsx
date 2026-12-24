import { lazy, Suspense } from "react";
import { CONTATO } from "@/components/site/SiteFooter";
import FormularioContato from "@/components/site/FormularioContato";
import Reveal from "@/components/site/Reveal";
import { Icon } from "@/components/ui/Icon";
import { useEmpreendimentosPublicos } from "@/data/empreendimentosPublicos";
import { usePageTitle } from "@/hooks/usePageTitle";
import fotoDoTime from "@/assets/instagram/time-place.webp";

// O mapa pesa: só baixa nesta página, depois do formulário.
const MiniMapa = lazy(() => import("@/components/site/MiniMapa"));

export default function ContatoPage() {
  usePageTitle("Contato");
  const { itens } = useEmpreendimentosPublicos();
  return (
    <main className="pb-claro">
      <div className="mx-auto grid max-w-7xl gap-x-14 gap-y-8 px-4 pb-16 pt-10 sm:px-6 sm:pb-20 sm:pt-16 lg:grid-cols-[1fr_1.05fr]">
        <Reveal className="min-w-0 self-end">
          <h1 className="font-sans text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl">Vamos conversar sobre o seu próximo imóvel</h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-ink-2">Deixe seus dados e um corretor da Place fala com você pelo WhatsApp ou por telefone.</p>
        </Reveal>

        {/* No celular o formulário vem logo depois do título; a foto e o endereço ficam embaixo. */}
        <Reveal atraso={100} className="min-w-0 lg:row-span-2">
          <div className="rounded-3xl border border-line bg-card p-5 shadow-[0_30px_70px_-45px_rgba(8,21,43,.5)] sm:p-8">
            <h2 className="mb-5 text-xl font-bold tracking-tight">Deixe seus dados</h2>
            <FormularioContato opcoes={itens} canal="página de contato" />
          </div>
        </Reveal>

        <Reveal atraso={160} className="min-w-0">
          <div className="overflow-hidden rounded-3xl border border-line bg-card">
            <img src={fotoDoTime} alt="Time da Place Brokers no escritório" width="1024" height="768" loading="lazy" decoding="async" className="aspect-[16/9] w-full object-cover" />
            <div className="p-5 sm:p-6">
              <h2 className="text-lg font-bold tracking-tight">Nosso escritório</h2>
              <p className="mt-2 flex items-start gap-2.5 text-[0.9375rem] leading-snug text-ink-2"><Icon name="mapPin" className="mt-0.5 size-4.5 shrink-0 text-gold" /> {CONTATO.endereco}</p>
              <p className="mt-2 flex items-start gap-2.5 text-[0.9375rem] leading-snug text-ink-2"><Icon name="clock" className="mt-0.5 size-4.5 shrink-0 text-gold" /> {CONTATO.horario}</p>
              <a href={CONTATO.mapa} target="_blank" rel="noreferrer" className="mt-5 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#0b203b] px-5 text-sm font-bold text-white transition hover:bg-[#13315a] max-sm:w-full">
                <Icon name="map" className="size-4.5" /> Como chegar
              </a>
            </div>
          </div>
        </Reveal>

        <Reveal atraso={200} className="min-w-0 lg:col-span-2">
          <div className="isolate h-72 overflow-hidden rounded-3xl border border-line sm:h-96">
            <Suspense fallback={<div className="grid size-full place-items-center text-sm text-ink-2">Carregando mapa…</div>}>
              <MiniMapa {...CONTATO.ponto} titulo="Escritório da Place Brokers" zoom={17} />
            </Suspense>
          </div>
        </Reveal>
      </div>
    </main>
  );
}
