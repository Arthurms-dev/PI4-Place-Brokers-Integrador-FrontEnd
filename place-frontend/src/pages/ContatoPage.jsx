import { CONTATO } from "@/components/site/SiteFooter";
import FormularioContato from "@/components/site/FormularioContato";
import { useEmpreendimentosPublicos } from "@/data/empreendimentosPublicos";
import { usePageTitle } from "@/hooks/usePageTitle";

export default function ContatoPage() {
  usePageTitle("Contato");
  const { itens } = useEmpreendimentosPublicos();
  const canais = [
    ["Como funciona", "Você envia seus dados e um especialista retorna para você", null],
    ["Horário de atendimento", CONTATO.horario, null],
    ["Escritório", CONTATO.endereco, CONTATO.mapa],
  ];
  return (
    <main className="mx-auto grid max-w-7xl gap-x-16 gap-y-10 px-4 pb-20 pt-10 sm:px-6 sm:pt-16 lg:grid-cols-[1fr_1.05fr]">
      <div>
        <h1 className="text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">Vamos conversar sobre o seu próximo imóvel</h1>
        <dl className="mt-8 space-y-5">
          {canais.map(([rotulo, valor, link]) => (
            <div key={rotulo}>
              <dt className="text-[15px] text-ink-2">{rotulo}</dt>
              <dd className="text-lg font-semibold leading-snug break-words">
                {valor}
                {link && <a href={link} target="_blank" rel="noreferrer" className="flex min-h-11 w-fit items-center text-[15px] text-gold underline decoration-[#d6af78] underline-offset-4 hover:decoration-current">Ver no mapa</a>}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="min-w-0 rounded-3xl border border-line bg-card p-5 sm:p-8">
        <h2 className="text-xl font-bold tracking-tight">Deixe seus dados</h2>
        <p className="mb-5 mt-1 text-[15px] text-ink-2">Um especialista entra em contato para ajudar você a escolher.</p>
        <FormularioContato opcoes={itens} canal="página de contato" />
      </div>
    </main>
  );
}
