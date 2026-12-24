import { Card } from "@/components/ui/Card";
import { ContadorKpi } from "./ContadorKpi";
import { Delta } from "@/components/ui/Delta";
import { Icon } from "@/components/ui/Icon";

const ICONS = {
  vgv: "chart",
  visits: "users",
  topProperties: "home",
  bookings: "calendar",
  rating: "star",
};

// Colunas no desktop: todos do mesmo tamanho, numa linha só. O VGV se destaca pela cor.
const COLUNAS_XL = { 2: "xl:grid-cols-2", 3: "xl:grid-cols-3", 4: "xl:grid-cols-4", 5: "xl:grid-cols-5" };

export function KpiCards({ kpis }) {
  // Abaixo de 1280 px são 2 colunas: se sobrar um card sozinho na última linha, ele ocupa a linha toda.
  const sobraUm = kpis.filter((k) => k.id !== "vgv").length % 2 === 1;
  return (
    <section aria-label="Indicadores principais" className={`pb-kpi-grid grid grid-cols-2 gap-3 sm:gap-4 ${COLUNAS_XL[kpis.length] ?? "xl:grid-cols-3"}`}>
      {kpis.map((kpi, i) => (
        <Card key={kpi.id} className={`pb-kpi-card relative min-w-0 px-4 py-4 sm:px-6 sm:py-6 ${kpi.id === "vgv" ? "pb-kpi-feature max-xl:col-span-2" : `xl:col-span-1 ${sobraUm && i === kpis.length - 1 ? "max-xl:col-span-2" : ""}`}`}>
          {/* Rótulo quebra só entre palavras. */}
          <div className={`flex items-start justify-between gap-3 ${kpi.id === "vgv" ? "xl:min-h-10" : "min-h-10"}`}><span className="min-w-0 text-sm font-semibold leading-snug text-ink-2 [overflow-wrap:normal] [word-break:normal]">{kpi.label}</span>
          <span className={`grid size-9 shrink-0 place-items-center rounded-xl border border-gold/15 text-gold max-[479px]:hidden ${kpi.id === "vgv" ? "bg-gold/15" : "bg-gold/8"}`}>
            <Icon name={ICONS[kpi.id]} className="size-[18px]" />
          </span></div>
          <div className={`pb-kpi-value mb-4 mt-3 whitespace-nowrap text-[1.625rem] sm:text-[1.875rem] font-bold tracking-[-0.045em] tabular-nums ${kpi.id === "vgv" ? "text-gold" : "text-ink"}`}><ContadorKpi id={kpi.id} valor={kpi.value} /></div>
          <div className="pb-kpi-bottom flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-line-soft pt-3"><Delta value={kpi.delta} /><span className="text-xs text-ink-3">{kpi.footnote}</span></div>
        </Card>
      ))}
    </section>
  );
}
