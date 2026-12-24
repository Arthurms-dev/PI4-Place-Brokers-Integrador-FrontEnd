import { Numeros } from "@/components/ui/Numeros";

function mesmoDia(dataISO, ref = new Date()) {
  const d = new Date(dataISO);
  return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth() && d.getDate() === ref.getDate();
}

function isMesAtual(dataISO) {
  const d = new Date(dataISO);
  const hoje = new Date();
  return d.getFullYear() === hoje.getFullYear() && d.getMonth() === hoje.getMonth();
}

export default function AgendamentosSummary({ agendamentos = [], onFiltrar }) {
  const hoje = agendamentos.filter((a) => mesmoDia(a.dataHora) && a.status !== "cancelado").length;
  const confirmados = agendamentos.filter((a) => a.status === "confirmado").length;
  const pendentes = agendamentos.filter((a) => a.status === "agendado").length;

  const doMes = agendamentos.filter((a) => isMesAtual(a.dataHora));
  const concluidosOuFalta = doMes.filter((a) => a.status === "realizado" || a.status === "nao_compareceu");
  const taxaNoShow = concluidosOuFalta.length
    ? Math.round((concluidosOuFalta.filter((a) => a.status === "nao_compareceu").length / concluidosOuFalta.length) * 100)
    : 0;

  // Tocar em "Confirmados" ou "Aguardando" mostra esses agendamentos em lista (estejam em que semana estiverem).
  const filtrar = (status, valor) => (onFiltrar && valor > 0 ? { onClick: () => onFiltrar(status) } : {});
  return (
    <Numeros rotulo="Resumo dos agendamentos" itens={[
      { rotulo: "Hoje", valor: hoje },
      { rotulo: "Confirmados", valor: confirmados, ...filtrar("confirmado", confirmados) },
      { rotulo: "Aguardando confirmação", valor: pendentes, ...filtrar("agendado", pendentes) },
      { rotulo: "Faltas no mês", valor: `${taxaNoShow}%` },
    ]} />
  );
}
