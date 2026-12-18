// Aceite do lead da roleta: enquanto o prazo corre, a API não manda nome nem telefone do cliente.

/** Lead da roleta esperando o aceite do corretor. */
export const esperandoAceite = (lead) => Boolean(lead?.aceiteAte);

/** Nome para mostrar: o lead esperando aceite ainda não tem nome para o corretor. */
export const nomeDoLead = (lead) => lead?.nome ?? "Novo lead";

/** Tempo que falta para aceitar: { texto: "9:42", esgotado: false }. */
export function tempoParaAceite(aceiteAte, agora = Date.now()) {
  const resto = Math.max(0, new Date(aceiteAte).getTime() - new Date(agora).getTime());
  const s = Math.ceil(resto / 1000);
  return { texto: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`, esgotado: resto === 0 };
}
