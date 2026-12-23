import { Selo, Vazio } from "@/components/admin/equipe/ui";
import { formatarTelefone } from "@/lib/atendimento";
import { Icon } from "@/components/ui/Icon";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useDadosEquipe } from "./useDadosEquipe";
import { brl } from "@/lib/format";

const zap = (tel, nome) => `https://wa.me/55${tel.replace(/\D/g, "")}?text=${encodeURIComponent(`Olá, ${nome}!`)}`;
const iniciais = (n) => n.trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase();

export default function MinhaEquipePage() {
  usePageTitle("Minha equipe");
  const { equipes, membros, leads, vendas, agenda, carregando, erro } = useDadosEquipe();
  const agora = new Date();

  if (carregando) {
    return <div className="grid gap-3 lg:grid-cols-2" aria-busy="true">{[0, 1, 2, 3].map((i) => <div key={i} className="h-40 animate-pulse rounded-2xl bg-card" />)}</div>;
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-7">
      <div>
        <h1>Minha equipe</h1>
        <p className="mt-1 text-[15px] text-ink-2">Os corretores que respondem a você e como cada um está.</p>
      </div>
      {erro && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">{erro}</p>}

      {!equipes.length ? (
        <Vazio>Você ainda não tem uma equipe. Peça ao admin para atribuir você como gerente em Equipe → Equipes da Place.</Vazio>
      ) : (
        equipes.map((eq) => {
          const doTime = membros.filter((m) => m.equipeId === eq.id);
          return (
            <section key={eq.id} className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold tracking-tight">{eq.nome}</h2>
                {eq.sede && <Selo tom="ouro">{eq.sede}</Selo>}
                {eq.diretoria && <Selo tom="azul">{eq.diretoria}</Selo>}
                <span className="text-[13px] text-ink-3">{doTime.length} {doTime.length === 1 ? "corretor" : "corretores"}</span>
              </div>
              {doTime.length === 0 ? (
                <Vazio>Nenhum corretor nesta equipe ainda. O admin move os corretores em Equipe.</Vazio>
              ) : (
                <ul className="divide-y divide-line">
                  {doTime.map((m) => {
                    const meusLeads = leads.filter((l) => l.corretor?.id === m.id);
                    const confirmadas = vendas.filter((v) => v.corretor_id === m.id && v.status === "confirmada");
                    const visitas = agenda.filter((a) => a.corretor?.id === m.id && new Date(a.dataHora) >= agora && ["agendado", "confirmado"].includes(a.status)).length;
                    const dados = [
                      ["Leads", meusLeads.length],
                      ["Novos", meusLeads.filter((l) => l.status === "novo").length],
                      ["Vendas", confirmadas.length],
                      ["Visitas", visitas],
                    ];
                    return (
                      <li key={m.id} className="flex flex-wrap items-center gap-x-8 gap-y-3 py-4 max-sm:gap-x-4">
                        <div className="flex min-w-0 flex-1 basis-72 max-sm:basis-[70%] items-center gap-3.5">
                          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-gold/15 text-[15px] font-bold text-gold">{iniciais(m.nome)}</span>
                          <div className="min-w-0">
                            <p className="truncate text-base font-semibold">{m.nome}{!m.ativo && <span className="font-medium text-[#ff9d94]"> (inativo)</span>}</p>
                            <p className="truncate text-sm text-ink-2">{m.telefone ? formatarTelefone(m.telefone) : m.email}</p>
                          </div>
                        </div>
                        <dl className="flex gap-6 max-sm:order-2 max-sm:w-full max-sm:justify-between">
                          {dados.map(([r, n]) => (
                            <div key={r} className="flex flex-col-reverse">
                              <dt className="text-[13px] text-ink-2">{r}</dt>
                              <dd className="text-lg font-bold tabular-nums">{n}</dd>
                            </div>
                          ))}
                        </dl>
                        <p className="w-32 text-[13px] text-ink-2 max-sm:order-3 max-sm:w-full max-sm:text-[15px]">Vendeu <b className="text-base sm:block font-bold tabular-nums text-ink">{brl(confirmadas.reduce((t, v) => t + Number(v.valor), 0))}</b></p>
                        {m.telefone ? (
                          <a href={zap(m.telefone, m.nome)} target="_blank" rel="noreferrer" aria-label={`WhatsApp de ${m.nome}`} className="grid size-12 shrink-0 place-items-center rounded-full bg-[#25D366] text-[#06210f] transition hover:brightness-110">
                            <Icon name="messageCircle" className="size-5" />
                          </a>
                        ) : <span className="w-12 max-sm:hidden" aria-hidden="true" />}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })
      )}
    </div>
  );
}