// Busca do topo dos painéis: telas do menu, leads, clientes e imóveis num lugar só.

export const semAcento = (v) => String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const digitos = (v) => String(v ?? "").replace(/\D/g, "");

/** Nome, imóvel ou e-mail por trecho; telefone por 4 números ou mais, com ou sem pontuação. */
function combina(termo, textos, telefone) {
  const t = semAcento(termo);
  const n = digitos(termo);
  return textos.some((x) => semAcento(x).includes(t)) || (n.length >= 4 && !/[a-z]/.test(t) && digitos(telefone).includes(n));
}

/**
 * @param {string} termo
 * @param {{ telas?: object[], leads?: object[], clientes?: object[], imoveis?: object[] }} dados
 * @returns {{ titulo: string, itens: { id: string, tipo: string, nome: string, detalhe?: string, foto?: string, item: object }[] }[]}
 */
export function buscarNoPainel(termo, { telas = [], leads = [], clientes = [], imoveis = [] } = {}, limite = 4) {
  if (semAcento(termo).length < 2) return [];
  const grupos = [
    ["Leads", leads.filter((l) => l.nome && combina(termo, [l.nome, l.email], l.telefone))
      .map((l) => ({ id: `l${l.id}`, tipo: "lead", nome: l.nome, detalhe: l.empreendimento?.nome, item: l }))],
    ["Clientes", clientes.filter((c) => c.nome && combina(termo, [c.nome, c.email], c.telefone))
      .map((c) => ({ id: `c${c.id}`, tipo: "cliente", nome: c.nome, detalhe: "Na carteira", item: c }))],
    ["Imóveis", imoveis.filter((e) => combina(termo, [e.nome, e.bairro, e.cidade, e.construtora?.nome]))
      .map((e) => ({ id: `i${e.id}`, tipo: "imovel", nome: e.nome, detalhe: [e.bairro, e.cidade].filter(Boolean).join(", "), foto: e.capa_miniatura_url || e.capa_url, item: e }))],
    ["Telas", telas.filter((i) => combina(termo, [i.label])).map((i) => ({ id: i.href, tipo: "tela", nome: i.label, item: i }))],
  ];
  return grupos.map(([titulo, itens]) => ({ titulo, itens: itens.slice(0, limite) })).filter((g) => g.itens.length);
}
