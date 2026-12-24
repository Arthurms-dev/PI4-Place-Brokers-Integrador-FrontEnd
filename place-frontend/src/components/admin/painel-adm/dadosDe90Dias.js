import { getDashboardData } from "@/services/dashboard";

// Mesmo período padrão de Indicadores (90 dias), para os dois mostrarem os mesmos números.
const isoLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function dadosDe90Dias() {
  const ate = new Date();
  const de = new Date();
  de.setDate(de.getDate() - 89);
  return getDashboardData({ de: isoLocal(de), ate: isoLocal(ate) });
}
