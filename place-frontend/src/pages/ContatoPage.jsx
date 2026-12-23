import { CONTATO } from "@/components/site/SiteFooter";
import FormularioContato from "@/components/site/FormularioContato";
import { Icon } from "@/components/ui/Icon";
import { useEmpreendimentosPublicos } from "@/data/empreendimentosPublicos";
import { usePageTitle } from "@/hooks/usePageTitle";

export default function ContatoPage() {
  usePageTitle("Contato");
  const { itens } = useEmpreendimentosPublicos();
  const canais = [
    ["messageCircle", "Como funciona", "Você envia seus dados e um especialista retorna para você", null],
    ["clock", "Horário de atendimento", CONTATO.horario, null],
    ["mapPin", "Escritório (ver no mapa)", CONTATO.endereco, CONTATO.mapa],
  ];
  return (
    <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
      <div>
        <h1 className="mt-3 max-w-2xl font-sans text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">Vamos conversar sobre o seu próximo imóvel</h1>
      </div>

      <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_1.1fr]">
        <div className="min-w-0 space-y-3">
          {canais.map(([icone, rotulo, valor, link], i) => {
            const miolo = (
              <>
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-gold/15 text-gold"><Icon name={icone} className="size-6" /></span>
                <span className="min-w-0">
                  <span className="block text-sm text-ink-2">{rotulo}</span>
                  <span className="block text-[15px] font-medium leading-snug break-words">{valor}</span>
                </span>
              </>
            );
            return (
              <div key={rotulo}>
                {link ? (
                  <a href={link} target={link.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="flex items-center gap-4 rounded-2xl border border-line bg-card p-4 transition-colors hover:border-gold/60">{miolo}</a>
                ) : (
                  <div className="flex items-center gap-4 rounded-2xl border border-line bg-card p-4">{miolo}</div>
                )}
              </div>
            );
          })}
        </div>

        <div className="min-w-0">
          <div className="rounded-3xl border border-gold/40 bg-card p-6 shadow-xl shadow-black/30 sm:p-8">
            <h2 className="text-xl font-semibold">Deixe seus dados</h2>
            <p className="mb-5 mt-1 text-sm text-ink-2">Um especialista entra em contato para ajudar você a escolher.</p>
            <FormularioContato opcoes={itens} canal="página de contato" />
          </div>
        </div>
      </div>
    </main>
  );
}
