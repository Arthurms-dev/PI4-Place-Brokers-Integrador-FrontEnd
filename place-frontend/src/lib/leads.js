export const LEAD_STATUSES = [
  { value: "novo", label: "Novo", dot: "bg-info" },
  { value: "em_atendimento", label: "Em atendimento", dot: "bg-gold" },
  { value: "convertido", label: "Convertido", dot: "bg-ok" },
  { value: "perdido", label: "Perdido", dot: "bg-danger" },
];

export const STATUS_BY_VALUE = Object.fromEntries(LEAD_STATUSES.map((s) => [s.value, s]));

export function formatLocation(empreendimento) {
  if (!empreendimento) return "";
  return `${empreendimento.bairro}, ${empreendimento.cidade}/${empreendimento.uf}`;
}

export function needsAttention(lead) {
  return lead.status === "novo" && !lead.corretor && !lead.noPainelDesde;
}