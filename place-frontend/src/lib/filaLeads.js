// Ordem dos leads em aberto: primeiro quem precisa do corretor agora, depois os retornos marcados, depois o resto.
import { chegadaDoLead, tempoDesde } from "@/lib/atendimento";

const HORA = { hour: "2-digit", minute: "2-digit" };

/** "hoje, 17:30", "ontem, 09:00", "amanhã, 09:00", "sex., 25/12, 10:00" */
export function quandoFalado(iso, agora = new Date()) {
  const d = new Date(iso);
  const dias = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date(agora).setHours(0, 0, 0, 0)) / 86400000);
  const dia = { [-1]: "ontem", 0: "hoje", 1: "amanhã" }[dias] ?? d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });
  return `${dia}, ${d.toLocaleTimeString("pt-BR", HORA)}`;
}

/** "acaba amanhã, 09:00" ou, se já passou e o próximo lote do painel ainda não saiu, "acabou ontem, 20:01". */
export const prazoFalado = (iso, agora = new Date()) => `${new Date(iso) < agora ? "acabou" : "acaba"} ${quandoFalado(iso, agora)}`;

/** Parado há mais de 48 horas: se nada recomeçar o prazo, o lead sai da lista e vai para o painel. */
export const vaiSairDaLista = (lead) => lead.status === "em_atendimento" && Boolean(lead.vaiAoPainelEm);

/** O que fazer com o lead em aberto: { grupo: "agora" | "marcados" | "conversa", texto, urgente }. */
export function situacaoDoLead(lead, retorno, agora = new Date()) {
  if (lead.status === "novo") {
    const tempo = tempoDesde(chegadaDoLead(lead), agora);
    return { grupo: "agora", ordem: 0, data: new Date(chegadaDoLead(lead)), texto: tempo === "agora" ? "Chegou agora" : `Esperando contato ${tempo}`, urgente: true };
  }
  if (lead.vaiAoPainelEm) {
    return { grupo: "agora", ordem: 1, data: new Date(lead.vaiAoPainelEm), texto: `Prazo ${prazoFalado(lead.vaiAoPainelEm, agora)}`, urgente: true };
  }
  if (retorno) {
    const data = new Date(retorno.proximoContatoEm);
    return data < agora
      ? { grupo: "agora", ordem: 2, data, texto: `Retorno atrasado: era ${quandoFalado(data, agora)}`, urgente: true }
      : { grupo: "marcados", ordem: 0, data, texto: `Retornar ${quandoFalado(data, agora)}`, urgente: false };
  }
  return { grupo: "conversa", ordem: 0, data: new Date(0), texto: "Sem retorno marcado", urgente: false };
}

const GRUPOS = [["agora", "Precisam de você"], ["marcados", "Retorno marcado"], ["conversa", "Em conversa"]];

/** Leads em aberto separados por grupo; grupo vazio não aparece. */
export function filaDeLeads(leads = [], retornos = {}, agora = new Date()) {
  const itens = leads.map((lead) => ({ lead, situacao: situacaoDoLead(lead, retornos[lead.id], agora) }));
  return GRUPOS.map(([id, titulo]) => ({
    id,
    titulo,
    itens: itens.filter((i) => i.situacao.grupo === id).sort((a, b) => a.situacao.ordem - b.situacao.ordem || a.situacao.data - b.situacao.data),
  })).filter((g) => g.itens.length);
}
