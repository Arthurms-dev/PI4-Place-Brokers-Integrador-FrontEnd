import { useEffect, useState } from "react";
import { Meter } from "@/components/admin/dashboard/charts";
import { Selo, Vazio } from "@/components/admin/equipe/ui";
import { SeletorPeriodo } from "@/components/admin/periodo/SeletorPeriodo";
import { Icon } from "@/components/ui/Icon";
import { usePageTitle } from "@/hooks/usePageTitle";
import { intervaloDoFiltro, rotuloDoIntervalo } from "@/lib/periodoDashboard";
import { INDICADORES, brlCurto, comparar, minutos, percentual } from "@/lib/desempenho";
import { getPainelDesempenho } from "@/services/desempenho";

const TEXTOS = {
  admin: { titulo: "Desempenho", descricao: "Corretores e equipes da Place, no ranking por VGV." },
  diretor: { titulo: "Desempenho", descricao: "Corretores e equipes da sua diretoria, no ranking por VGV." },
  gerente: { titulo: "Desempenho da equipe", descricao: "Seus corretores no ranking por VGV." },
  corretor: { titulo: "Meu desempenho", descricao: "Seus números no período. Só você e a gestão veem." },
};

function Variacao({ atual, anterior, taxa, menorMelhor }) {
  const c = comparar(atual, anterior, { taxa, menorMelhor });
  if (!c) return null;
  const tom = c.melhorou == null ? "text-ink-3" : c.melhorou ? "text-ok" : "text-danger";
  const seta = c.valor > 0 ? "arrowUp" : "arrowDown";
  return (
    <span className={`inline-flex items-center gap-0.5 text-[11px] font-medium ${tom}`}>
      {c.valor !== 0 && <Icon name={seta} className="size-3" strokeWidth={2.4} />}
      {Math.abs(c.valor).toLocaleString("pt-BR")}{c.unidade === "%" ? "%" : ` ${c.unidade}`}
    </span>
  );
}

function Cartao({ indicador, atual, anterior, atraso }) {
  const { rotulo, formato, destaque, taxa, menorMelhor, nota } = indicador;
  return (
    <div style={{ animationDelay: `${atraso}ms` }} className="animate-fade-up flex min-w-0 flex-col rounded-2xl border border-line bg-card p-4">
      <p className="text-[12px] text-ink-3">{rotulo}</p>
      <p className={`mt-1 truncate text-2xl font-semibold tabular-nums ${destaque ? "text-gold" : ""}`}>{formato(atual)}</p>
      <div className="mt-auto flex flex-wrap items-center gap-x-2 pt-2">
        <Variacao atual={atual} anterior={anterior} taxa={taxa} menorMelhor={menorMelhor} />
        <span className="text-[11px] text-ink-3">{anterior == null ? "sem base no período anterior" : `antes ${formato(anterior)}`}</span>
      </div>
      {nota && <p className="mt-1 text-[11px] text-ink-3/80">{nota}</p>}
    </div>
  );
}

function Posicao({ n }) {
  const primeiro = n === 1;
  return (
    <span aria-label={`${n}º lugar`} className={`grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-semibold tabular-nums ${primeiro ? "bg-gold-gradient text-[#1a1408]" : n <= 3 ? "bg-gold/15 text-gold" : "bg-white/5 text-ink-2"}`}>
      {n}
    </span>
  );
}

/** Linha do ranking: no celular empilha, no computador vira colunas. */
function LinhaRanking({ item, maxVgv, subtitulo, atraso }) {
  const a = item.atual;
  // [rótulo, rótulo curto do celular, valor]
  const numeros = [
    ["Vendas", "Vendas", a.vendas],
    ["Leads", "Leads", a.leadsRecebidos],
    ["Aceite", "Aceite", minutos(a.tempoAceiteMin)],
    ["Lead → visita", "→ visita", percentual(a.conversaoLeadVisita)],
    ["Visita → venda", "→ venda", percentual(a.conversaoVisitaVenda)],
  ];
  return (
    <li style={{ animationDelay: `${atraso}ms` }} className="animate-fade-up grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 border-t border-line-soft py-3.5 first:border-t-0 lg:grid-cols-[auto_minmax(0,1.4fr)_minmax(0,1fr)_repeat(5,4.75rem)]">
      <Posicao n={item.posicao} />
      <div className="min-w-0">
        <p className="flex items-center gap-2 truncate text-sm font-medium">
          <span className="truncate">{item.nome}</span>
          {item.ativo === false && <Selo>Inativo</Selo>}
        </p>
        {subtitulo && <p className="truncate text-[12px] text-ink-3">{subtitulo}</p>}
      </div>
      <div className="text-right lg:text-left">
        <p className={`text-sm font-semibold tabular-nums ${item.posicao === 1 && a.vgv > 0 ? "text-gold" : ""}`}>{brlCurto(a.vgv)}</p>
        <Variacao atual={a.vgv} anterior={item.anterior.vgv} />
        <Meter pct={maxVgv ? (a.vgv / maxVgv) * 100 : 0} atraso={atraso} className="mt-1.5 hidden lg:block" />
      </div>
      <dl className="col-span-3 grid grid-cols-5 gap-2 rounded-xl bg-white/[0.03] px-2 py-2 text-center lg:contents">
        {numeros.map(([rotulo, curto, valor]) => (
          <div key={rotulo} className="min-w-0 lg:text-right">
            <dt className="truncate text-[10px] text-ink-3 lg:sr-only"><span aria-hidden="true">{curto}</span><span className="sr-only">{rotulo}</span></dt>
            <dd className="text-[13px] tabular-nums text-ink-2">{valor}</dd>
          </div>
        ))}
      </dl>
    </li>
  );
}

function Ranking({ titulo, itens, subtitulo, vazio }) {
  const maxVgv = Math.max(0, ...itens.map((i) => i.atual.vgv));
  return (
    <section className="animate-fade-up rounded-2xl border border-line bg-card p-5">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[15px] font-semibold">{titulo}</h2>
        <p className="text-[12px] text-ink-3">ordem por VGV confirmado</p>
      </div>
      {!itens.length ? (
        <Vazio>{vazio}</Vazio>
      ) : (
        <>
          <div aria-hidden="true" className="hidden grid-cols-[auto_minmax(0,1.4fr)_minmax(0,1fr)_repeat(5,4.75rem)] gap-x-3 pb-1 text-[11px] uppercase tracking-wider text-ink-3 lg:grid">
            <span className="w-8" />
            <span />
            <span>VGV</span>
            {["Vendas", "Leads", "Aceite", "Lead → visita", "Visita → venda"].map((t) => <span key={t} className="text-right normal-case tracking-normal">{t}</span>)}
          </div>
          <ol>
            {itens.map((item, i) => <LinhaRanking key={item.id} item={item} maxVgv={maxVgv} subtitulo={subtitulo(item)} atraso={Math.min(i, 12) * 40} />)}
          </ol>
        </>
      )}
    </section>
  );
}

/** @param {{ cargo: string, embutido?: boolean }} props embutido: aba "Corretores e equipes" de Relatórios (o título é o de Relatórios). */
export default function DesempenhoPage({ cargo, embutido = false, carregar = getPainelDesempenho }) {
  const textos = TEXTOS[cargo] ?? TEXTOS.admin;
  usePageTitle(embutido ? "Relatórios" : textos.titulo);
  const [filtro, setFiltro] = useState({ tipo: "dias", dias: 30 });
  const [equipeId, setEquipeId] = useState("");
  const [opcoesEquipe, setOpcoesEquipe] = useState([]);
  const [estado, setEstado] = useState({ dados: null, erro: "", carregando: true });

  useEffect(() => {
    const intervalo = intervaloDoFiltro(filtro);
    if (!intervalo.ok) return undefined;
    let ativo = true;
    setEstado((e) => ({ ...e, carregando: true, erro: "" }));
    carregar({ de: intervalo.de, ate: intervalo.ate, equipeId })
      .then((dados) => {
        if (!ativo) return;
        setEstado({ dados, erro: "", carregando: false });
        // Guarda as equipes da primeira resposta (sem filtro) para o seletor não encolher.
        if (!equipeId) setOpcoesEquipe(dados.equipes.map((e) => ({ id: e.id, nome: e.nome })).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")));
      })
      .catch((err) => ativo && setEstado({ dados: null, erro: err?.message || "Não foi possível carregar o desempenho.", carregando: false }));
    return () => {
      ativo = false;
    };
  }, [filtro, equipeId, carregar]);

  const { dados, erro, carregando } = estado;
  const ehCorretor = cargo === "corretor";

  return (
    <div className="space-y-5">
      <div className={`animate-fade-up flex flex-wrap items-end gap-3 ${embutido ? "justify-end" : "justify-between"}`}>
        {!embutido && (
          <div>
            <p className="pb-eyebrow">Indicadores por pessoa</p>
            <h1 className="text-xl font-semibold">{textos.titulo}</h1>
            <p className="text-[13px] text-ink-2">{textos.descricao}</p>
          </div>
        )}
        <div className="flex flex-wrap items-start gap-2">
          {opcoesEquipe.length > 1 && (
            <label className="flex h-11 items-center gap-2 rounded-xl border border-line bg-card-2 px-3 text-xs text-ink-2">
              Equipe
              <select value={equipeId} onChange={(e) => setEquipeId(e.target.value)} className="h-full bg-transparent text-sm text-ink outline-none scheme-dark">
                <option value="">Todas</option>
                {opcoesEquipe.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
              </select>
            </label>
          )}
          <SeletorPeriodo filtro={filtro} onMudar={setFiltro} />
        </div>
      </div>

      {dados && (
        <p className="animate-fade-in text-[12px] text-ink-3">
          {rotuloDoIntervalo(dados.periodo)} · comparado a {rotuloDoIntervalo(dados.anterior)}
        </p>
      )}

      {erro && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">{erro}</p>}

      {carregando && !dados ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6" aria-busy="true">
          {INDICADORES.map((i) => <div key={i.id} className="h-28 animate-pulse rounded-2xl bg-card" />)}
        </div>
      ) : dados && (
        <div key={`${dados.periodo.de}-${dados.periodo.ate}-${equipeId}`} className={`space-y-4 transition-opacity ${carregando ? "opacity-60" : ""}`} aria-busy={carregando}>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            {INDICADORES.map((ind, i) => (
              <Cartao key={ind.id} indicador={ind} atual={dados.total.atual[ind.id]} anterior={dados.total.anterior[ind.id]} atraso={i * 50} />
            ))}
          </div>

          {!ehCorretor && dados.equipes.length > 1 && (
            <Ranking titulo="Ranking das equipes" itens={dados.equipes} vazio="Nenhuma equipe."
              subtitulo={(e) => `${e.corretores} ${e.corretores === 1 ? "corretor" : "corretores"}`} />
          )}
          {!ehCorretor && (
            <Ranking titulo="Ranking dos corretores" itens={dados.corretores} vazio={cargo === "diretor" && !equipeId && dados.equipes.length === 0 ? "Nenhuma equipe na sua diretoria ainda. O admin liga as equipes à diretoria em Equipe › Equipes da Place." : "Nenhum corretor aprovado nesse filtro."}
              subtitulo={(c) => c.equipe?.nome ?? (cargo === "admin" ? "Sem equipe" : null)} />
          )}
        </div>
      )}
    </div>
  );
}
