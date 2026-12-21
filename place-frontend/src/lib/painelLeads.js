// Painel de leads parados: lotes às 8h, 11h e 14h de Recife (UTC-3, sem horário de verão), de segunda a sábado, menos feriado.
const LOTES = [8, 11, 14];
const HORA = 60 * 60 * 1000;
const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

/** Próximo lote do painel: "hoje às 11h", "amanhã às 8h", "segunda às 8h". `feriados`: dias AAAA-MM-DD sem lote. */
export function proximoLote(agora = new Date(), feriados = []) {
  const recife = new Date(new Date(agora).getTime() - 3 * HORA); // os campos UTC desta data são a hora de Recife
  for (let d = 0; ; d += 1) {
    const dia = new Date(Date.UTC(recife.getUTCFullYear(), recife.getUTCMonth(), recife.getUTCDate() + d));
    if (dia.getUTCDay() === 0 || feriados.includes(dia.toISOString().slice(0, 10))) continue;
    const hora = LOTES.find((h) => dia.getTime() + h * HORA > recife.getTime());
    if (hora) return `${["hoje", "amanhã"][d] ?? DIAS[dia.getUTCDay()]} às ${hora}h`;
  }
}
