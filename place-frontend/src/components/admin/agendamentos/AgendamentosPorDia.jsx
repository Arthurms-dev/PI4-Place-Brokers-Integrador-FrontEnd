import AgendamentoStatusBadge from "./AgendamentoStatusBadge";

const inicioDoDia = (d) => new Date(d).setHours(0, 0, 0, 0);
function nomeDoDia(t) {
  const dias = Math.round((t - inicioDoDia(new Date())) / 86400000);
  if (dias === 0) return "Hoje";
  if (dias === 1) return "Amanhã";
  return new Date(t).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
}

/** De hoje em diante, um bloco por dia; dia sem compromisso não aparece. */
export default function AgendamentosPorDia({ agendamentos, onSelecionar }) {
  const porDia = new Map();
  for (const a of agendamentos.filter((x) => inicioDoDia(x.dataHora) >= inicioDoDia(new Date())).sort((x, y) => new Date(x.dataHora) - new Date(y.dataHora))) {
    const dia = inicioDoDia(a.dataHora);
    porDia.set(dia, [...(porDia.get(dia) ?? []), a]);
  }
  if (!porDia.size) return <p className="rounded-2xl bg-card px-5 py-6 text-[15px] text-ink-2">Nenhum compromisso de hoje em diante com esses filtros.</p>;

  return (
    <div className="space-y-7">
      {[...porDia].map(([dia, lista]) => (
        <section key={dia}>
          <h2 className="text-lg font-bold first-letter:uppercase">{nomeDoDia(dia)}</h2>
          <ul className="divide-y divide-line">
            {lista.map((a) => (
              <li key={a.id}>
                <button type="button" onClick={() => onSelecionar(a)} className="flex w-full items-start gap-3 rounded-xl py-3.5 sm:gap-5 text-left hover:text-gold">
                  <b className="w-16 shrink-0 whitespace-nowrap text-xl font-bold leading-6 tabular-nums">{new Date(a.dataHora).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</b>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-base font-semibold">{a.cliente?.nome ?? "Cliente"}</b>
                    <span className="block text-[15px] text-ink-2">{a.tipo === "visita_imovel" ? a.empreendimento?.nome ?? "Imóvel" : a.local ?? "Escritório"}, com {a.corretor?.nome ?? "ninguém"}</span>
                  </span>
                  <AgendamentoStatusBadge status={a.status} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
