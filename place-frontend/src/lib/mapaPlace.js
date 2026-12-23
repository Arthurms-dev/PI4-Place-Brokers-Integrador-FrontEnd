import { projetar } from "../data/mapaLitoral.js";

/** Só entra no mapa quem tem o ponto exato; localização aproximada fica na lista da cidade, sem ponto. */
export const temPontoExato = (item) => item.lat != null && item.lng != null && !item.localAproximado;

/** Cidades com mais empreendimentos primeiro (empate: ordem alfabética), com o meio dos pontos exatos. */
export function agruparCidades(itens) {
  const grupos = new Map();
  for (const item of itens) {
    if (!item.cidade) continue;
    const g = grupos.get(item.cidade) ?? { cidade: item.cidade, itens: [] };
    g.itens.push(item);
    grupos.set(item.cidade, g);
  }
  return [...grupos.values()].sort((a, b) => b.itens.length - a.itens.length || a.cidade.localeCompare(b.cidade, "pt-BR"));
}

// O litoral, de Itamaracá a Tamandaré, cabe na altura; a costa do Recife fica em `costaX` pixels.
const TOPO = 285;
const ALTURA = 1080;
const COSTA_DO_RECIFE = 1462;

export function enquadrarLitoral({ h }, costaX) {
  const s = h / ALTURA;
  return { s, x: costaX - COSTA_DO_RECIFE * s, y: -TOPO * s };
}

/** Aproxima do meio de um conjunto de pontos (lat, lng). */
export function enquadrarPontos(pontos, { w, h }) {
  const p = pontos.map(([lat, lng]) => projetar(lat, lng));
  const [x0, x1] = [Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0]))];
  const [y0, y1] = [Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))];
  const s = Math.min(6, (w * 0.6) / Math.max(x1 - x0, 20), (h * 0.7) / Math.max(y1 - y0, 20));
  return { s, x: w / 2 - ((x0 + x1) / 2) * s, y: h / 2 - ((y0 + y1) / 2) * s };
}

/** Empilha os nomes sem um cobrir o outro, cada um o mais perto possível da sua cidade. */
export function empilhar(alturas, passo, limite) {
  const saida = [];
  alturas.forEach((y, i) => saida.push(Math.max(y, i ? saida[i - 1] + passo : passo / 2)));
  for (let i = saida.length - 1; i >= 0; i -= 1) {
    saida[i] = Math.min(saida[i], i === saida.length - 1 ? limite - passo / 2 : saida[i + 1] - passo);
  }
  return saida;
}
