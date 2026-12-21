// Formatação do painel de desempenho (UC11). Os números vêm prontos da API.

export const brl = (n) => Number(n ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

/** R$ 1,2 mi / R$ 850 mil, para caber nos cartões e nas linhas do ranking. */
export function brlCurto(n) {
  const v = Number(n ?? 0);
  if (Math.abs(v) >= 1_000_000) return `R$ ${(v / 1_000_000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi`;
  if (Math.abs(v) >= 10_000) return `R$ ${Math.round(v / 1000).toLocaleString("pt-BR")} mil`;
  return brl(v);
}

export const minutos = (n) => (n == null ? "—" : n < 60 ? `${n} min` : `${Math.floor(n / 60)} h ${String(n % 60).padStart(2, "0")}`);
export const percentual = (n) => (n == null ? "—" : `${n.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`);

/**
 * Comparação com o período anterior.
 * Quantidades: variação em %; taxas: diferença em pontos percentuais. Sem base anterior: null (a tela diz "novo").
 * @returns {{ valor: number, unidade: "%" | "p.p.", melhorou: boolean } | null}
 */
export function comparar(atual, anterior, { taxa = false, menorMelhor = false } = {}) {
  if (atual == null || anterior == null) return null;
  let valor;
  if (taxa) valor = Math.round((atual - anterior) * 10) / 10;
  else if (anterior === 0) return null;
  else valor = Math.round(((atual - anterior) / anterior) * 1000) / 10;
  return { valor, unidade: taxa ? "p.p." : "%", melhorou: valor === 0 ? null : menorMelhor ? valor < 0 : valor > 0 };
}

/** Indicadores mostrados nos cartões, na ordem do cartão do Trello. */
export const INDICADORES = [
  { id: "vgv", rotulo: "VGV confirmado", formato: brlCurto, destaque: true },
  { id: "vendas", rotulo: "Vendas", formato: (n) => String(n) },
  { id: "leadsRecebidos", rotulo: "Leads recebidos", formato: (n) => String(n) },
  { id: "tempoAceiteMin", rotulo: "Tempo até o aceite", formato: minutos, menorMelhor: true, nota: "mediana dos leads da roleta" },
  { id: "conversaoLeadVisita", rotulo: "Lead → visita", formato: percentual, taxa: true, nota: "visitas realizadas ÷ leads" },
  { id: "conversaoVisitaVenda", rotulo: "Visita → venda", formato: percentual, taxa: true, nota: "vendas ÷ visitas realizadas" },
];

