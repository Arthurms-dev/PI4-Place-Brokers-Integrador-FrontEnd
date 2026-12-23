import { Selo, Vazio } from "@/components/admin/equipe/ui";
import { Icon } from "@/components/ui/Icon";
import { usePageTitle } from "@/hooks/usePageTitle";
import { linkWhatsApp } from "@/lib/atendimento";
import { brl } from "@/lib/format";
import { useDadosDiretoria } from "./useDadosDiretoria";

/** Só leitura: cada equipe com o gerente e os números. O ranking por VGV fica em Desempenho. */
export default function MinhaDiretoriaPage() {
  usePageTitle("Minha diretoria");
  const { diretoria, equipes, membros, leads, vendas, carregando, erro } = useDadosDiretoria();

  if (carregando) return <div className="space-y-3" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-card" />)}</div>;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-7">
      <div>
        <h1>{diretoria?.nome ?? "Minha diretoria"}</h1>
        <p className="mt-1 text-[15px] text-ink-2">Suas equipes e como cada uma está. Quem monta as equipes é o admin.</p>
      </div>
      {erro ? (
        <p role="alert" className="rounded-2xl bg-danger/15 px-5 py-4 text-[15px]">{erro}</p>
      ) : !diretoria ? (
        <Vazio>Sua conta ainda não está ligada a uma diretoria. Peça ao admin para escolher a diretoria em Equipe › Acessos internos.</Vazio>
      ) : equipes.length === 0 ? (
        <Vazio>Nenhuma equipe na sua diretoria ainda. O admin liga as equipes à diretoria em Equipe › Equipes da Place.</Vazio>
      ) : (
        <ul className="divide-y divide-line">
          {equipes.map((e) => {
            const corretores = membros.filter((m) => m.equipeId === e.id);
            const ids = new Set(corretores.map((c) => c.id));
            const daEquipe = leads.filter((l) => ids.has(l.corretor?.id));
            const confirmadas = vendas.filter((v) => v.status === "confirmada" && ids.has(v.corretor_id ?? v.corretor?.id));
            return (
              <li key={e.id} className="space-y-3 py-5 first:pt-0">
                <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
                  <div className="min-w-0 flex-1 basis-64">
                    <h2 className="flex flex-wrap items-center gap-2 text-xl font-bold tracking-tight">{e.nome} {e.sede && <Selo tom="ouro">{e.sede}</Selo>}</h2>
                    <p className="text-[15px] text-ink-2">{e.gerente?.nome ? `Gerente ${e.gerente.nome}` : "Sem gerente"}</p>
                  </div>
                  <dl className="flex gap-6 max-sm:w-full max-sm:justify-between">
                    {[["Corretores", corretores.length], ["Leads", daEquipe.length], ["Novos", daEquipe.filter((l) => l.status === "novo").length], ["Vendas", confirmadas.length]].map(([r, n]) => (
                      <div key={r} className="flex flex-col-reverse">
                        <dt className="text-[13px] text-ink-2">{r}</dt>
                        <dd className="text-lg font-bold tabular-nums">{n}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="w-32 text-[13px] text-ink-2 max-sm:flex-1 max-sm:text-[15px]">Vendeu <b className="text-base font-bold tabular-nums text-ink sm:block">{brl(confirmadas.reduce((t, v) => t + Number(v.valor), 0))}</b></p>
                  {e.gerente?.telefone ? (
                    <a href={linkWhatsApp(e.gerente.telefone)} target="_blank" rel="noreferrer" aria-label={`WhatsApp de ${e.gerente.nome}`} className="grid size-12 shrink-0 place-items-center rounded-full bg-[#25D366] text-[#06210f] transition hover:brightness-110">
                      <Icon name="messageCircle" className="size-5" />
                    </a>
                  ) : <span className="w-12 max-sm:hidden" aria-hidden="true" />}
                </div>
                {corretores.length > 0 && (
                  <details className="text-[15px]">
                    <summary className="flex min-h-11 w-fit cursor-pointer items-center text-ink-2 underline decoration-line underline-offset-4 hover:text-ink">Ver corretores</summary>
                    <p className="pb-1 text-ink-2">{corretores.map((c) => c.nome).join(", ")}</p>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
