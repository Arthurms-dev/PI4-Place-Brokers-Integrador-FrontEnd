import { api } from "@/lib/apiClient";

/** Painel de desempenho (UC11). A API limita o que cada cargo vê.
 * @param {{ de?: string, ate?: string, equipeId?: string, corretorId?: string }} [filtros] */
export function getPainelDesempenho(filtros = {}) {
  const query = new URLSearchParams(Object.entries(filtros).filter(([, v]) => v)).toString();
  return api.get(`/metricas/desempenho${query ? `?${query}` : ""}`);
}
