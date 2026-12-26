// Na mesma etapa, só duas conversas recomeçam as 72 horas. Depois disso o cliente precisa dar um passo novo.
// Cada passo vale uma vez, em qualquer ordem. Quem conta é o banco (20261229_lead_precisa_avancar.sql).
const PASSOS = [
  ["interesse", "pedir simulação ou querer visitar"],
  ["documentos", "mandar documentos"],
  ["visita_marcada", "marcar visita"],
  ["visita_realizada", "fazer a visita"],
];

/** "marcar visita ou fazer a visita": o que ainda recomeça o prazo deste lead. */
export function passosQueFaltam(etapas = []) {
  const faltam = PASSOS.filter(([id]) => !etapas.includes(id)).map(([, texto]) => texto);
  if (!faltam.length) return "fechar a venda";
  return faltam.length === 1 ? faltam[0] : `${faltam.slice(0, -1).join(", ")} ou ${faltam.at(-1)}`;
}

/** O que dizer ao corretor depois que ele registra uma conversa. */
export function respostaDaConversa({ renovou, precisaAvancar, etapas } = {}) {
  if (!precisaAvancar) return { titulo: "Anotado. As 72 horas recomeçaram." };
  return renovou === false
    ? { titulo: "Anotado, mas o prazo não recomeçou.", detalhe: `Já foram 2 conversas sem avançar. Para ficar com o lead, o cliente precisa ${passosQueFaltam(etapas)}.` }
    : { titulo: "Anotado. As 72 horas recomeçaram.", detalhe: `Na próxima, só recomeça se o cliente avançar: ${passosQueFaltam(etapas)}.` };
}

// Do mais longe ao mais perto da venda: a etapa e o próximo passo do corretor.
const CAMINHO = [
  ["conversa", "Conversando", "ofereça simulação ou visita"],
  ["interesse", "Quer simular ou visitar", "marque a visita"],
  ["documentos", "Vai mandar documentos", "cobre os documentos"],
  ["visita_marcada", "Visita marcada", "confirme o horário"],
  ["visita_realizada", "Já visitou", "faça a proposta"],
];

// Primeiro o lead com o prazo mais perto. Quem não tem prazo vai para o fim.
const prazo = (l) => (l.vaiAoPainelEm ? new Date(l.vaiAoPainelEm).getTime() : Infinity);
const porPrazo = (a, b) => (prazo(a) === prazo(b) ? 0 : prazo(a) - prazo(b));

// Colunas do quadro do corretor e as etapas do caminho que entram em cada uma.
const COLUNAS = [
  ["novos", "Novos", "Fale agora", []],
  ["conversa", "Conversando", "Ofereça a simulação", ["conversa"]],
  ["interesse", "Com interesse", "Marque a visita", ["interesse"]],
  ["documentos", "Documentos", "Cobre os documentos", ["documentos"]],
  ["visita", "Visita", "Faça a proposta", ["visita_marcada", "visita_realizada"]],
];

/** Quadro do corretor: os itens da fila separados por etapa, na mesma ordem de urgência da lista. */
export function quadroDeLeads(itens = []) {
  const etapas = caminhoDaVenda(itens.map((i) => i.lead));
  const etapaDe = new Map(etapas.flatMap((e) => e.leads.map((l) => [l.id, e.id])));
  return COLUNAS.map(([id, titulo, passo, dela]) => ({
    id, titulo, passo,
    itens: itens.filter(({ lead }) => (lead.status === "novo" ? id === "novos" : dela.includes(etapaDe.get(lead.id)))),
  }));
}

/** Leads em atendimento em cada etapa (cada um conta na mais adiantada) e o próximo passo para levar à seguinte. */
export function caminhoDaVenda(leads = []) {
  const ativos = leads.filter((l) => l.status === "em_atendimento").sort(porPrazo).map((lead) => ({
    lead,
    posicao: Math.max(0, ...(lead.etapas ?? []).map((e) => CAMINHO.findIndex(([id]) => id === e))),
  }));
  return CAMINHO.map(([id, rotulo, passo], i) => ({ id, rotulo, passo, leads: ativos.filter((a) => a.posicao === i).map((a) => a.lead) }));
}
