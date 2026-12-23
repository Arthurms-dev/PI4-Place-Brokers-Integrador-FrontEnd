const ESTILOS = {
  agendado: "text-ink-2",
  confirmado: "text-ok",
  realizado: "text-ink-3",
  cancelado: "text-danger",
  nao_compareceu: "text-gold",
};

const LABELS = {
  agendado: "Falta confirmar",
  confirmado: "Confirmado",
  realizado: "Realizado",
  cancelado: "Cancelado",
  nao_compareceu: "Não compareceu",
};

export default function AgendamentoStatusBadge({ status }) {
  const estilo = ESTILOS[status] ?? ESTILOS.agendado;
  const label = LABELS[status] ?? status;

  return (
    <span className={`whitespace-nowrap text-sm font-medium ${estilo}`}>
      {label}
    </span>
  );
}