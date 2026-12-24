import { useId } from "react";
import { Link } from "react-router-dom";
import { NumeroAnimado } from "./NumeroAnimado";
import { Card } from "@/components/ui/Card";
import { Delta } from "@/components/ui/Delta";
import { Icon } from "@/components/ui/Icon";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatDate, formatNumber } from "@/lib/format";
import { dadosDe90Dias } from "./dadosDe90Dias";

const moeda = (valor) => Number.isFinite(Number(valor))
  ? Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 })
  : "—";
const inteiro = (valor) => valor == null ? "—" : formatNumber(valor);
const percentual = (valor) => valor == null || !Number.isFinite(Number(valor)) ? "—" : `${formatNumber(valor, 1)}%`;

/** Junta os dias em até 15 pontos: 90 dias soltos viram um serrote que não mostra a tendência. */
export function resumirSerie(dias = [], pontos = 15) {
  const tamanho = Math.ceil(dias.length / pontos) || 1;
  const saida = [];
  for (let i = 0; i < dias.length; i += tamanho) saida.push(dias.slice(i, i + tamanho).reduce((soma, d) => soma + Number(d.value || 0), 0));
  return saida;
}

function Tendencia({ dias }) {
  const id = useId();
  const valores = resumirSerie(dias);
  const maior = Math.max(...valores, 0);
  if (valores.length < 2 || !maior) return null;
  const pontos = valores.map((v, i) => `${(i / (valores.length - 1)) * 100},${38 - (v / maior) * 34}`);
  return (
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true" className="mt-4 h-14 w-full">
      <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="var(--color-gold)" stopOpacity=".32" />
        <stop offset="1" stopColor="var(--color-gold)" stopOpacity="0" />
      </linearGradient>
      <polygon points={`0,40 ${pontos.join(" ")} 100,40`} fill={`url(#${id})`} />
      <polyline points={pontos.join(" ")} fill="none" stroke="var(--color-gold)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Indicador({ titulo, valor, icone, link, variacao, nota, dias, principal = false }) {
  return (
    <Link to={link} className={`block min-w-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${principal ? "col-span-2" : ""}`}>
      <Card className={`flex h-full min-w-0 flex-col transition-colors hover:border-gold ${principal ? "pb-vgv-destaque" : ""}`}>
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-ink-2">{titulo}</p>
          <span className={`grid size-9 shrink-0 place-items-center rounded-xl border border-gold/20 bg-gold/10 text-gold ${principal ? "" : "max-[479px]:hidden xl:max-2xl:hidden"}`}><Icon name={icone} className="size-[18px]" /></span>
        </div>
        <p className={`mt-3 break-words font-bold tracking-tight tabular-nums ${principal ? "text-[clamp(2rem,3vw,2.75rem)] text-gold" : "text-[clamp(1.6rem,2vw,2rem)] text-ink"}`}><NumeroAnimado texto={valor} /></p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-ink-3"><Delta value={variacao} className="text-sm" />{nota}</p>
        {dias && <div className="mt-auto"><Tendencia dias={dias} /></div>}
      </Card>
    </Link>
  );
}

export function ResumoOperacional() {
  const { data, loading, error } = useAsyncData(dadosDe90Dias);
  const kpi = (id) => data?.kpis?.find((item) => item.id === id);
  const variacao = (id) => data?.platform?.find((item) => item.id === id)?.delta;
  const NOTA = "ante os 90 dias anteriores";

  return (
    <section aria-labelledby="painel-resumo-title" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="painel-resumo-title" className="text-lg font-semibold">Últimos 90 dias</h2>
        {data?.period?.start && <p className="text-sm text-ink-3">{formatDate(data.period.start)} a {formatDate(data.period.end)}</p>}
      </div>
      {error && (
        <Card role="alert" className="border-danger/40 text-sm text-danger">
          Não foi possível buscar os números agora. Tente recarregar a página em um minuto.
        </Card>
      )}
      {loading && !data && (
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-6 xl:gap-4" role="status" aria-label="Carregando os números">
          {[0, 1, 2, 3, 4].map((i) => <div key={i} className={`h-44 animate-pulse rounded-2xl bg-card ${i === 0 ? "col-span-2" : ""}`} />)}
        </div>
      )}
      {data && (
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-6 xl:gap-4">
          <Indicador principal titulo="VGV confirmado" valor={moeda(kpi("vgv")?.value)} icone="chart" link="/admin/vendas" variacao={kpi("vgv")?.delta} nota={kpi("vgv")?.footnote} />
          <Indicador titulo="Leads captados" valor={inteiro(data.leadsTotal)} icone="users" link="/admin/leads" variacao={variacao("leads")} nota={variacao("leads") == null ? null : NOTA} />
          <Indicador titulo="Viraram cliente" valor={percentual(data.leadsConversionRate)} icone="trendingUp" link="/admin/relatorios" variacao={variacao("conversion")} nota={variacao("conversion") == null ? null : NOTA} />
          <Indicador titulo="Acessos no site" valor={inteiro(kpi("visits")?.value)} icone="home" link="/admin/dashboard" variacao={kpi("visits")?.delta} dias={data.visits} />
          <Indicador titulo="Agendamentos" valor={inteiro(kpi("bookings")?.value)} icone="calendar" link="/admin/agendamentos" variacao={kpi("bookings")?.delta} dias={data.bookings} />
        </div>
      )}
    </section>
  );
}
