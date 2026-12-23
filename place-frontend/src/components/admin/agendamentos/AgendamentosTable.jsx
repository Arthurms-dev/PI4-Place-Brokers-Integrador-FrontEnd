import AgendamentoStatusBadge from "./AgendamentoStatusBadge";
import AgendamentoTipoBadge from "./AgendamentoTipoBadge";

function formatarDataHora(iso) {
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

export default function AgendamentosTable({ agendamentos = [], onSelecionar }) {
  if (!agendamentos.length) {
    return (
      <div className="animate-fade-in rounded-2xl border border-dashed border-line p-10 text-center text-sm text-ink-2">
        Nenhum agendamento encontrado com os filtros atuais.
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      {/* PC: tabela */}
      <div className="hidden overflow-x-auto md:block">
        <table className="min-w-full text-[15px]">
          <thead className="border-b border-line-soft text-left">
            <tr>
              {["Data/hora", "Tipo", "Cliente", "Corretor", "Imóvel", "Status"].map((t) => (
                <th key={t} className="py-3 pr-4">{t}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line-soft">
            {agendamentos.map((a) => (
              <tr key={a.id} onClick={() => onSelecionar(a)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelecionar(a); } }} tabIndex={0} aria-label={`Ver agendamento de ${a.cliente?.nome ?? "cliente"}`} className="cursor-pointer transition-colors hover:bg-card-2 focus-visible:outline-2 focus-visible:outline-gold">
                <td className="whitespace-nowrap py-3 pr-4 font-medium">{formatarDataHora(a.dataHora)}</td>
                <td className="py-3 pr-4"><AgendamentoTipoBadge tipo={a.tipo} /></td>
                <td className="py-3 pr-4 text-ink-2">{a.cliente?.nome ?? "—"}</td>
                <td className="py-3 pr-4 text-ink-2">{a.corretor?.nome ?? "—"}</td>
                <td className="py-3 pr-4 text-ink-2">{a.empreendimento?.nome ?? "—"}</td>
                <td className="py-3 pr-4"><AgendamentoStatusBadge status={a.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-line md:hidden">
        {agendamentos.map((a) => (
          <li key={a.id}>
            <button
              type="button"
              onClick={() => onSelecionar(a)}
              className="w-full space-y-0.5 py-3.5 text-left"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[15px] text-ink-2">{formatarDataHora(a.dataHora)}</p>
                  <p className="truncate font-semibold">{a.cliente?.nome ?? "—"}</p>
                </div>
                <AgendamentoStatusBadge status={a.status} />
              </div>
              <p className="truncate text-[15px] text-ink-2">
                Com {a.corretor?.nome ?? "ninguém"}, {a.tipo === "visita_imovel" ? a.empreendimento?.nome ?? "Imóvel" : a.local ?? "Escritório"}
              </p>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}