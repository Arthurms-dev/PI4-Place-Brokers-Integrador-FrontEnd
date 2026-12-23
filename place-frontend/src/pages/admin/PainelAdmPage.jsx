import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { agruparAvisosIguais } from "@/components/admin/painel-adm/agruparAvisos";
import { criarFeedsDoCatalogo } from "@/components/admin/painel-adm/catalogoFeeds";
import { AvisoNotificacoes } from "@/components/leads/AvisoNotificacoes";
import { Numeros } from "@/components/ui/Numeros";
import { useAsyncData } from "@/hooks/useAsyncData";
import { usePageTitle } from "@/hooks/usePageTitle";
import { brl, formatDate, formatNumber } from "@/lib/format";
import { needsAttention } from "@/lib/leads";
import { listarMembros } from "@/services/admin/equipe";
import { getLeads } from "@/services/admin/leads";
import { listarClientesParaAprovar } from "@/services/aprovacoes";
import { getDashboardData } from "@/services/dashboard";
import { listarEmpreendimentos } from "@/services/empreendimentos";
import { getAvisosSeguranca } from "@/services/painel";
import { listarVendas } from "@/services/vendas";

// Mesmo período padrão dos Indicadores (90 dias), para as duas telas mostrarem os mesmos números.
const isoLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function dadosDe90Dias() {
  const de = new Date();
  de.setDate(de.getDate() - 89);
  return getDashboardData({ de: isoLocal(de), ate: isoLocal(new Date()) });
}

/** O que espera uma decisão do admin. Se uma das buscas falhar, as outras continuam aparecendo. */
async function carregarPendencias() {
  const [leads, vendas, membros, clientes] = await Promise.allSettled([getLeads(), listarVendas(), listarMembros(), listarClientesParaAprovar()]);
  const conta = (r, teste) => (r.status === "fulfilled" ? (r.value ?? []).filter(teste).length : 0);
  return {
    falhou: [leads, vendas, membros, clientes].some((r) => r.status === "rejected"),
    itens: [
      { n: conta(leads, needsAttention), um: "lead novo sem corretor", varios: "leads novos sem corretor", acao: "Distribuir", to: "/admin/leads?corretor=sem" },
      { n: conta(vendas, (v) => v.status === "pendente"), um: "venda para confirmar", varios: "vendas para confirmar", acao: "Conferir", to: "/admin/vendas" },
      { n: conta(membros, (m) => m.status === "pendente" && m.cargo === "corretor"), um: "corretor para aprovar", varios: "corretores para aprovar", acao: "Aprovar", to: "/admin/equipe" },
      { n: conta(clientes, () => true), um: "cliente para aprovar", varios: "clientes para aprovar", acao: "Aprovar", to: "/admin/clientes" },
    ].filter((i) => i.n > 0),
  };
}

const TITULO = "text-xl font-bold tracking-tight";

function Pendencias() {
  const { data, loading, error } = useAsyncData(carregarPendencias);
  if (loading) return <div className="h-48 animate-pulse rounded-3xl bg-card" aria-busy="true" aria-label="Carregando" />;
  const itens = data?.itens ?? [];
  return (
    <section>
      <h2 className={TITULO}>{itens.length ? "Esperando você" : "Nada esperando você"}</h2>
      {(error || data?.falhou) && <p role="alert" className="mt-2 text-[15px] text-danger">Não foi possível conferir tudo agora. Atualize a página em alguns minutos.</p>}
      {itens.length > 0 && (
        <ul className="mt-1 divide-y divide-line">
          {itens.map((i) => (
            <li key={i.to}>
              <Link to={i.to} className="group flex min-h-18 items-center gap-4 py-3">
                <b className="w-12 shrink-0 text-3xl font-bold tabular-nums tracking-tight text-gold">{i.n}</b>
                <span className="min-w-0 flex-1 text-[17px] font-semibold">{i.n === 1 ? i.um : i.varios}</span>
                <span className="shrink-0 text-[15px] text-ink-2 underline decoration-line underline-offset-4 group-hover:text-ink">{i.acao}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Lista({ titulo, itens, inicial = 4 }) {
  const [todos, setTodos] = useState(false);
  if (!itens?.length) return null;
  return (
    <section>
      <h2 className={TITULO}>{titulo}</h2>
      <ul className="mt-1 divide-y divide-line">
        {(todos ? itens : itens.slice(0, inicial)).map((i) => (
          <li key={i.id} className="py-3.5">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="min-w-0 text-base font-semibold">{i.title}</h3>
              <span className="shrink-0 text-sm text-ink-3">{formatDate(i.date)}</span>
            </div>
            <p className="mt-0.5 text-[15px] leading-relaxed text-ink-2">{i.description}{i.vezes > 1 ? ` Aconteceu ${i.vezes} vezes.` : ""}</p>
          </li>
        ))}
      </ul>
      {itens.length > inicial && (
        <button type="button" onClick={() => setTodos((v) => !v)} aria-expanded={todos} className="min-h-11 text-[15px] text-ink-2 underline decoration-line underline-offset-4 hover:text-ink">
          {todos ? "Mostrar menos" : `Ver todos (${itens.length})`}
        </button>
      )}
    </section>
  );
}

export default function PainelAdmPage() {
  usePageTitle("Início");
  const { user } = useOutletContext();
  const numeros = useAsyncData(dadosDe90Dias);
  const avisos = useAsyncData(getAvisosSeguranca);
  const { pendencias } = criarFeedsDoCatalogo(useAsyncData(listarEmpreendimentos));
  const kpi = (id) => numeros.data?.kpis.find((k) => k.id === id);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-9">
      <h1>Olá, {user.name.split(" ")[0]}!</h1>

      <AvisoNotificacoes usuarioId={user.id} titulo="Receba os avisos no celular"
        texto="O celular toca quando um lead ficar sem corretor depois das 10h, mesmo com o site fechado." />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-12">
        <Pendencias />
        {numeros.error ? (
          <p role="alert" className="self-start rounded-3xl bg-card p-6 text-[15px] text-ink-2">Não foi possível carregar os números agora. Atualize a página em alguns minutos.</p>
        ) : !numeros.data ? (
          <div className="h-72 animate-pulse rounded-3xl bg-card" />
        ) : (
          <Numeros
            destaque={{ to: "/admin/vendas", rotulo: "Vendido em 90 dias", valor: brl(kpi("vgv")?.value ?? 0), detalhe: kpi("vgv")?.footnote }}
            linhas={[
              { to: "/admin/leads", rotulo: "Leads recebidos", valor: formatNumber(numeros.data.leadsTotal) },
              { to: "/admin/relatorios", rotulo: "Viraram cliente", valor: `${formatNumber(numeros.data.leadsConversionRate, 1)}%` },
              { to: "/admin/agendamentos", rotulo: "Visitas e reuniões", valor: formatNumber(kpi("bookings")?.value ?? 0) },
              { to: "/admin/dashboard", rotulo: "Acessos no site", valor: formatNumber(kpi("visits")?.value ?? 0) },
            ]}
          />
        )}
      </div>

      <div className="grid gap-x-12 gap-y-9 empty:hidden lg:grid-cols-2">
        <Lista titulo="Imóveis no site com algo faltando" itens={pendencias.data} />
        <Lista titulo="Avisos de segurança" itens={agruparAvisosIguais(avisos.data)} />
      </div>
    </div>
  );
}
