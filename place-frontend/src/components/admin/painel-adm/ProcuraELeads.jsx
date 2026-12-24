import { Link } from "react-router-dom";
import { Avatar } from "@/components/ui/Avatar";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Meter } from "@/components/admin/dashboard/charts";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatNumber } from "@/lib/format";
import { dadosDe90Dias } from "./dadosDe90Dias";

const STATUS = {
  novo: ["Novo", "border-gold/40 bg-gold/15 text-gold"],
  atendimento: ["Em atendimento", "border-info/40 bg-info/12 text-info"],
  convertido: ["Virou cliente", "border-ok/40 bg-ok/12 text-ok"],
};

function haQuanto(iso) {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  if (min < 1440) return `há ${Math.round(min / 60)} h`;
  const dias = Math.round(min / 1440);
  return `há ${dias} ${dias === 1 ? "dia" : "dias"}`;
}

const verTudo = (para, texto) => <Link to={para} className="inline-flex min-h-11 shrink-0 items-center text-sm font-semibold text-gold hover:underline">{texto}</Link>;

/** O que os visitantes mais olham no site e quem acabou de chamar. Some se a API não responder (o resumo já avisa). */
export function ProcuraELeads() {
  const { data } = useAsyncData(dadosDe90Dias);
  if (!data) return null;
  const imoveis = data.topProperties.slice(0, 4);
  const leads = data.recentLeads.slice(0, 5);
  const maior = Math.max(...imoveis.map((i) => i.views), 1);

  return (
    <section className="grid gap-4 lg:grid-cols-2" aria-label="Procura e leads recentes">
      <Card>
        <CardHeader title="Imóveis mais procurados" description="O que os visitantes mais abriram no site" action={verTudo("/admin/dashboard", "Ver indicadores")} />
        {imoveis.length === 0 ? <EmptyState>Nenhum imóvel foi aberto no período.</EmptyState> : (
          <ol className="space-y-4">
            {imoveis.map((i, n) => (
              <li key={i.id} className="flex items-center gap-4">
                {i.imageUrl
                  ? <img src={i.imageUrl} alt="" loading="lazy" decoding="async" className="h-16 w-24 shrink-0 rounded-xl object-cover" />
                  : <span className="h-16 w-24 shrink-0 rounded-xl bg-white/5" />}
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="truncate text-[0.9375rem] font-semibold">{i.title}</p>
                    <p className="shrink-0 text-[0.9375rem] font-bold tabular-nums">{formatNumber(i.views)}</p>
                  </div>
                  <p className="mb-2 truncate text-sm text-ink-3">{[i.city, i.state].filter(Boolean).join(", ")}</p>
                  <Meter pct={(i.views / maior) * 100} atraso={n * 90} />
                </div>
              </li>
            ))}
          </ol>
        )}
      </Card>

      <Card>
        <CardHeader title="Leads que chegaram" description="Os mais recentes primeiro" action={verTudo("/admin/leads", "Ver todos")} />
        {leads.length === 0 ? <EmptyState>Nenhum lead chegou no período.</EmptyState> : (
          <ul className="divide-y divide-line-soft">
            {leads.map((l) => {
              const [rotulo, cor] = STATUS[l.status] ?? STATUS.novo;
              return (
                <li key={l.id} className="flex items-center gap-3.5 py-3 first:pt-0 last:pb-0">
                  <Avatar name={l.name ?? "Lead"} className="size-11 text-sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.9375rem] font-semibold">{l.name}</p>
                    <p className="truncate text-sm text-ink-3">{l.property}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs ${cor}`}>{rotulo}</span>
                    <p className="mt-1 text-xs text-ink-3">{haQuanto(l.createdAt)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </section>
  );
}
