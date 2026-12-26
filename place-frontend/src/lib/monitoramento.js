// Monitoramento de erros (Sentry) carregado depois que a página abre, e só se houver DSN.
// Antes ele vinha no arquivo principal e pesava na primeira visita do site público (revisão de 21/12/2026).
// Erros que acontecem antes de o Sentry carregar ficam numa fila e são enviados quando ele chega.

let sentry = null;
const fila = [];

// Pegar só estas duas funções deixa de fora a gravação de tela e o formulário de feedback, que o site não usa.
const baixarSentry = () => import("@sentry/react").then(({ init, captureException }) => ({ init, captureException }));

/** @param {{ dsn?: string, ambiente?: string, carregar?: () => Promise<object> }} [opcoes] */
export function iniciarMonitoramento({ dsn = import.meta.env.VITE_SENTRY_DSN, ambiente = import.meta.env.MODE, carregar = baixarSentry } = {}) {
  if (!dsn) return Promise.resolve(false);
  return carregar().then((S) => {
    S.init({ dsn, environment: ambiente, tracesSampleRate: 0.1 });
    sentry = S;
    for (const [erro, extra] of fila.splice(0)) S.captureException(erro, { extra });
    return true;
  }).catch(() => false);
}

/** Registra um erro de tela (a proteção de erro chama aqui). */
export function relatarErro(erro, extra) {
  if (sentry) sentry.captureException(erro, { extra });
  else if (fila.length < 20) fila.push([erro, extra]);
}

/** Só para testes. */
export function _reiniciarMonitoramento() {
  sentry = null;
  fila.length = 0;
}
