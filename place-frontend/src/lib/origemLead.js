// De onde veio cada lead, para o marketing ver qual anúncio traz cliente.
// A campanha não tem coluna própria: o site manda os utm_* como uma linha da mensagem
// ("Origem: utm_source=facebook, utm_campaign=...", ver lib/utm.js), e é dela que a origem é lida.

const ROTULO_ORIGEM = { corretor: "Cadastrado pelo corretor", site: "Site, sem campanha", demo: "Demonstração" };

/** Lê a linha "Origem: ..." da mensagem. Sem ela, devolve null. */
export function utmsDaMensagem(mensagem = "") {
  const linha = String(mensagem ?? "").split("\n").find((l) => l.startsWith("Origem: "));
  if (!linha) return null;
  const utms = {};
  for (const par of linha.slice("Origem: ".length).split(", ")) {
    const i = par.indexOf("=");
    if (i > 0) utms[par.slice(0, i)] = par.slice(i + 1);
  }
  return Object.keys(utms).length ? utms : null;
}

/** "facebook · lancamento-araca", "google", "Cadastrado pelo corretor"... */
export function origemDoLead(lead) {
  const u = utmsDaMensagem(lead?.mensagem);
  if (u) {
    const fonte = u.utm_source ?? u.utm_medium;
    const campanha = u.utm_campaign;
    if (fonte || campanha) return [fonte, campanha].filter(Boolean).join(" · ");
  }
  return ROTULO_ORIGEM[lead?.origem] ?? lead?.origem ?? "Sem origem";
}

/** Leads por origem, da que mais traz para a que menos, com quantos viraram cliente. */
export function leadsPorOrigem(leads = []) {
  const m = new Map();
  for (const l of leads) {
    const rotulo = origemDoLead(l);
    const atual = m.get(rotulo) ?? { rotulo, valor: 0, convertidos: 0 };
    atual.valor += 1;
    if (l.status === "convertido") atual.convertidos += 1;
    m.set(rotulo, atual);
  }
  return [...m.values()]
    .sort((a, b) => b.valor - a.valor || b.convertidos - a.convertidos)
    .map((i) => ({ ...i, extra: `${i.convertidos} ${i.convertidos === 1 ? "virou cliente" : "viraram clientes"} · ${Math.round((i.convertidos / i.valor) * 100)}%` }));
}
