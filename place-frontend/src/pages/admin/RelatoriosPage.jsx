import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import DesempenhoPage from "@/pages/DesempenhoPage";
import { Meter } from "@/components/admin/dashboard/charts";
import { Vazio } from "@/components/admin/equipe/ui";
import { Abas } from "@/components/ui/Abas";
import { Resumo } from "@/components/ui/Resumo";
import { usePageTitle } from "@/hooks/usePageTitle";
import { getAgendamentos } from "@/services/admin/agendamentos";
import { getLeads } from "@/services/admin/leads";
import { listarVendas } from "@/services/vendas";
import { SeletorPeriodo } from "@/components/admin/periodo/SeletorPeriodo";
import { intervaloDoFiltro } from "@/lib/periodoDashboard";
import { brl } from "@/lib/format";
import { leadsPorOrigem } from "@/lib/origemLead";

const FUNIL = [["novo", "Novos"], ["em_atendimento", "Em atendimento"], ["convertido", "Convertidos"], ["perdido", "Perdidos"]];
const AGENDA = [["agendado", "Agendados"], ["confirmado", "Confirmados"], ["realizado", "Realizados"], ["nao_compareceu", "Não compareceram"], ["cancelado", "Cancelados"]];

const listarLeadsAdmin = async () => (await getLeads()) ?? [];

function Bloco({ titulo, nota, children }) {
  return (
    <section>
      <h2 className="text-lg font-bold tracking-tight">{titulo}</h2>
      {nota && <p className="mt-0.5 text-[15px] text-ink-2">{nota}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Barras({ itens, vazio, formato = (n) => n }) {
  if (!itens.some((i) => i.valor > 0) && !itens.length) return <p className="py-6 text-center text-sm text-ink-3">{vazio}</p>;
  const max = Math.max(...itens.map((i) => i.valor), 1);
  return (
    <ul className="space-y-4">
      {itens.map((i, k) => (
        <li key={i.rotulo}>
          <div className="flex items-baseline justify-between gap-3 text-[15px]">
            <span className="truncate">{i.rotulo}</span>
            <span className="shrink-0 font-semibold tabular-nums">{formato(i.valor)}{i.extra ? <span className="ml-2 font-normal text-ink-2">{i.extra}</span> : null}</span>
          </div>
          <Meter pct={(i.valor / max) * 100} atraso={k * 70} className="mt-1.5" />
        </li>
      ))}
    </ul>
  );
}

const ABAS = [["vendas", "Vendas"], ["pessoas", "Corretores e equipes"]];

/** Relatórios e Desempenho numa tela só (revisão de 21/12/2026): aba Vendas e aba Corretores e equipes. */
export default function RelatoriosPage() {
  const [params, setParams] = useSearchParams();
  const aba = params.get("aba") === "pessoas" ? "pessoas" : "vendas";
  const abas = (
    <Abas rotulo="Relatórios" itens={ABAS} ativo={aba} onEscolher={(id) => setParams(id === "vendas" ? {} : { aba: id }, { replace: true })} />
  );
  if (aba === "pessoas") {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <div className="animate-fade-up">
          <h1>Relatórios</h1>
          <p className="mt-1 max-w-2xl text-[15px] text-ink-2">Corretores e equipes no ranking por VGV, com o período anterior.</p>
        </div>
        {abas}
        <DesempenhoPage cargo="admin" embutido />
      </div>
    );
  }
  return <RelatorioVendas abas={abas} />;
}

function RelatorioVendas({ abas }) {
  usePageTitle("Relatórios");
  const [filtro, setFiltro] = useState({ tipo: "dias", dias: 30 });
  const [dados, setDados] = useState({ vendas: [], leads: [], agenda: [] });
  const [falhas, setFalhas] = useState([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;
    Promise.allSettled([listarVendas(), listarLeadsAdmin(), getAgendamentos()]).then(([v, l, a]) => {
      if (!ativo) return;
      setDados({ vendas: v.value ?? [], leads: l.value ?? [], agenda: a.value ?? [] });
      setFalhas([["vendas", v], ["leads", l], ["agendamentos", a]].filter(([, r]) => r.status === "rejected").map(([n]) => n));
      setCarregando(false);
    });
    return () => {
      ativo = false;
    };
  }, []);

  const r = useMemo(() => {
    // Mesmo período do Dashboard: dias de Recife, do primeiro ao último dia escolhido.
    const intervalo = filtro.tipo === "tudo" ? null : intervaloDoFiltro(filtro);
    const diaDe = (iso) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Recife" }).format(new Date(iso));
    const noPeriodo = (iso) => !intervalo?.ok || (iso && diaDe(iso) >= intervalo.de && diaDe(iso) <= intervalo.ate);
    const vendas = dados.vendas.filter((v) => noPeriodo(v.confirmado_em ?? v.criado_em));
    const confirmadas = vendas.filter((v) => v.status === "confirmada");
    const leads = dados.leads.filter((l) => noPeriodo(l.criadoEm));
    const agenda = dados.agenda.filter((a) => noPeriodo(a.dataHora));

    const soma = (l) => l.reduce((t, v) => t + Number(v.valor), 0);
    const agrupar = (lista, chave) => {
      const m = new Map();
      for (const v of lista) {
        const k = chave(v);
        const atual = m.get(k) ?? { rotulo: k, valor: 0, qtd: 0 };
        atual.valor += Number(v.valor);
        atual.qtd += 1;
        m.set(k, atual);
      }
      return [...m.values()].sort((a, b) => b.valor - a.valor).map((i) => ({ ...i, extra: `${i.qtd} ${i.qtd === 1 ? "venda" : "vendas"}` }));
    };
    const conta = (lista, campo, chaves) => chaves.map(([k, rotulo]) => ({ rotulo, valor: lista.filter((x) => x[campo] === k).length }));

    const convertidos = leads.filter((l) => l.status === "convertido").length;
    const realizados = agenda.filter((a) => a.status === "realizado").length;
    const faltas = agenda.filter((a) => a.status === "nao_compareceu").length;
    return {
      confirmadas,
      vgv: soma(confirmadas),
      ticket: confirmadas.length ? soma(confirmadas) / confirmadas.length : 0,
      conversao: leads.length ? (convertidos / leads.length) * 100 : 0,
      comparecimento: realizados + faltas ? (realizados / (realizados + faltas)) * 100 : 0,
      totalLeads: leads.length,
      porEmpreendimento: agrupar(confirmadas, (v) => v.empreendimento?.nome ?? "Sem empreendimento"),
      funil: conta(leads, "status", FUNIL),
      porOrigem: leadsPorOrigem(leads),
      agenda: conta(agenda, "status", AGENDA),
    };
  }, [dados, filtro]);

  function exportar() {
    const linhas = [["Data", "Corretor", "Cliente", "Empreendimento", "Valor (R$)"]];
    for (const v of r.confirmadas) {
      linhas.push([new Date(v.confirmado_em ?? v.criado_em).toLocaleDateString("pt-BR"), v.corretor?.nome ?? "", v.cliente?.nome ?? "", v.empreendimento?.nome ?? "", Number(v.valor).toFixed(2).replace(".", ",")]);
    }
    const csv = "\uFEFF" + linhas.map((l) => l.map((x) => `"${String(x).replaceAll('"', '""')}"`).join(";")).join("\r\n");
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })), download: "vendas-confirmadas.csv" });
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const indicadores = [
    ["VGV confirmado", brl(r.vgv)],
    ["Vendas confirmadas", r.confirmadas.length],
    ["Ticket médio", brl(r.ticket)],
    ["Leads que viraram cliente", `${r.conversao.toFixed(0)}%`],
    ["Comparecimento nas visitas", `${r.comparecimento.toFixed(0)}%`],
  ];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1>Relatórios</h1>
          <p className="mt-1 max-w-2xl text-[15px] text-ink-2">Desempenho de vendas, leads e visitas no período.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <SeletorPeriodo filtro={filtro} onMudar={setFiltro} comTudo />
          <button type="button" onClick={exportar} disabled={!r.confirmadas.length} className="h-11 rounded-xl border border-line px-4 text-sm text-ink-2 hover:text-ink disabled:opacity-40">Baixar vendas</button>
        </div>
      </div>

      {abas}

      {falhas.length > 0 && <p role="alert" className="rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">Não foi possível carregar: {falhas.join(", ")}. Os números dessas partes aparecem zerados.</p>}

      {carregando ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5" aria-busy="true">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-card" />)}</div>
      ) : (
        <div key={JSON.stringify(filtro)} className="space-y-10">
          <Resumo itens={indicadores} />

          <div className="grid gap-x-16 gap-y-10 lg:grid-cols-2">
            <Bloco titulo="VGV por empreendimento">
              {r.porEmpreendimento.length ? <Barras itens={r.porEmpreendimento} formato={(n) => brl(n)} /> : <Vazio>Nenhuma venda confirmada no período.</Vazio>}
            </Bloco>
            <Bloco titulo={`Funil de leads (${r.totalLeads})`}>
              <Barras itens={r.funil} vazio="Sem leads no período." />
            </Bloco>
            <Bloco titulo="Visitas e reuniões por status">
              <Barras itens={r.agenda} vazio="Sem agendamentos no período." />
            </Bloco>
            <Bloco titulo="Leads por origem e campanha" nota="Quem chegou sem link de anúncio aparece como Site, sem campanha.">
              {r.porOrigem.length ? <Barras itens={r.porOrigem} /> : <Vazio>Sem leads no período.</Vazio>}
            </Bloco>
          </div>
        </div>
      )}
    </div>
  );
}