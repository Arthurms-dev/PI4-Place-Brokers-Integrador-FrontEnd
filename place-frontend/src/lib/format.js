const TZ = "America/Sao_Paulo";

/** R$ 1.234.567 (sem centavos), como nos painéis. */
export const brl = (n) => Number(n).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

export function formatNumber(value, maxFractionDigits = 0) {
  const numero = Number(value);
  return Number.isFinite(numero) ? numero.toLocaleString("pt-BR", { maximumFractionDigits: maxFractionDigits }) : "—";
}

export function formatShortDate(iso) {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}

export function formatDate(iso) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export function formatDateTime(iso) {
  const date = new Date(iso);
  const day = date.toLocaleDateString("pt-BR", { timeZone: TZ });
  const time = date.toLocaleTimeString("pt-BR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
  return `${day} ${time}`;
}

export function initials(name) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}
