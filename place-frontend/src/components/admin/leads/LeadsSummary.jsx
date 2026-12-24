import { Numeros } from "@/components/ui/Numeros";

const SITUACOES = [
  ["novo", "Novos", "var(--color-info)"],
  ["em_atendimento", "Em atendimento", "var(--color-gold)"],
  ["convertido", "Convertidos", "var(--color-ok)"],
  ["perdido", "Perdidos", "var(--color-danger)"],
];

/** Os números já filtram a lista: tocar em "Novos" mostra os novos. */
export function LeadsSummary({ leads, status, onStatus }) {
  const conta = (s) => leads.filter((l) => l.status === s).length;
  const taxa = leads.length ? Math.round((conta("convertido") / leads.length) * 100) : 0;
  return (
    <Numeros
      rotulo="Resumo dos leads"
      itens={[
        { rotulo: "Todos os leads", valor: leads.length, detalhe: `${taxa}% viraram cliente`, onClick: () => onStatus("todos"), ativo: status === "todos" },
        ...SITUACOES.map(([id, rotulo, cor]) => ({ rotulo, valor: conta(id), cor, onClick: () => onStatus(status === id ? "todos" : id), ativo: status === id })),
      ]}
    />
  );
}
