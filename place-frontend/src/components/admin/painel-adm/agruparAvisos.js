// O mesmo aviso de segurança pode se repetir várias vezes no dia (o vigia só silencia por 30 min).
// No painel, avisos iguais (mesmo título, texto e gravidade) viram um item só, com quantas vezes aconteceu.
// A lista chega do mais novo para o mais antigo; o item agrupado fica com a data do mais recente.
export function agruparAvisosIguais(itens) {
  if (!Array.isArray(itens)) return itens;
  const grupos = new Map();
  for (const item of itens) {
    const chave = `${item.title}\u0000${item.description}\u0000${item.tagLabel ?? ""}`;
    const grupo = grupos.get(chave);
    if (grupo) grupo.vezes += 1;
    else grupos.set(chave, { ...item, vezes: 1 });
  }
  return [...grupos.values()];
}
