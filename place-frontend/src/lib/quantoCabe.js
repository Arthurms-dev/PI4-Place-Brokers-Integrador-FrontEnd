import { opcoesDeFaixa } from "./catalogoHome.js";

/** Valor que o site usa para comparar: parcela no Minha Casa Minha Vida, valor total nos demais. */
export const valorDeEntrada = (item, segmento) => (segmento === "mcmv" ? item.parcelaMin : item.precoMin);

/**
 * Separa os imóveis de um perfil pelas mesmas faixas do filtro da lista: cada um entra na primeira faixa que o alcança.
 * Tira as faixas vazias das pontas; acima da última faixa, vira "Sem limite" (valor "").
 */
export function separarPorFaixa(itens, segmento) {
  const comValor = itens.filter((i) => i.segmento === segmento && valorDeEntrada(i, segmento) != null);
  const faixas = opcoesDeFaixa(segmento).map((f) => ({ ...f, itens: [] }));
  const acima = { valor: "", rotulo: "Sem limite", itens: [] };
  for (const item of comValor) {
    (faixas.find((f) => valorDeEntrada(item, segmento) <= Number(f.valor)) ?? acima).itens.push(item);
  }
  const todas = [...faixas, acima];
  const cheias = todas.map((f) => f.itens.length > 0);
  const inicio = cheias.indexOf(true);
  return inicio < 0 ? [] : todas.slice(inicio, cheias.lastIndexOf(true) + 1);
}
