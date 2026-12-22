import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import { CAMPO, Campo, Folha, Selo, Vazio } from "@/components/admin/equipe/ui";
import { usePageTitle } from "@/hooks/usePageTitle";
import { listarEmpreendimentos } from "@/services/empreendimentos";
import { listarClientes } from "@/services/meusLeads";
import { criarVenda, decidirVenda, listarVendas } from "@/services/vendas";
import { VendaDaBase } from "@/components/vendas/VendaDaBase";
import { brl } from "@/lib/format";
import Contagem from "@/components/ui/Contagem";

// "2026-11-24" (só a data) vira meio-dia local, senão o fuso de Recife mostraria o dia anterior.
const dataCurta = (valor) => new Date(/^\d{4}-\d{2}-\d{2}$/.test(valor) ? `${valor}T12:00:00` : valor)
  .toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
/** Hoje em Recife, no formato do campo de data (AAAA-MM-DD). */
const hojeIso = () => new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
const STATUS = {
  pendente: { rotulo: "Aguardando", tom: "alerta" },
  confirmada: { rotulo: "Confirmada", tom: "ok" },
  recusada: { rotulo: "Recusada", tom: "perigo" },
};

function Indicador({ rotulo, destaque, children, rodape, atraso }) {
  return (
    <div style={{ animationDelay: `${atraso}ms` }} className="animate-fade-up rounded-2xl border border-line bg-card p-4">
      <p className="text-[12px] text-ink-3">{rotulo}</p>
      <p className={`mt-1 text-2xl font-semibold ${destaque ? "text-gold" : ""}`}>{children}</p>
      <p className="mt-0.5 text-[12px] text-ink-3">{rodape}</p>
    </div>
  );
}

const soDigitos = (s) => s.replace(/\D/g, "");
const moeda = (digitos) => (digitos ? (Number(digitos) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "");

function LancarVenda({ clienteInicial = "", empreendimentoInicial = "", onClose, onCriada }) {
  const [empreendimentos, setEmpreendimentos] = useState([]);
  const [clientes, setClientes] = useState(null);
  const [f, setF] = useState({ empreendimentoId: empreendimentoInicial, clienteId: clienteInicial, centavos: "", unidade: "", dataVenda: hojeIso() });
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    listarEmpreendimentos().then(setEmpreendimentos).catch(() => {});
    // Cliente que o gerente ainda não aprovou não recebe venda.
    listarClientes().then((l) => setClientes(l.filter((c) => !c.aguardaAprovacao))).catch(() => setClientes([]));
  }, []);

  const borda = (c) => (erros[c] ? "border-danger" : "border-line focus:border-gold");

  async function enviar(ev) {
    ev.preventDefault();
    const e = {};
    if (!f.empreendimentoId) e.empreendimentoId = "Escolha o empreendimento.";
    if (!f.clienteId) e.clienteId = "Escolha o cliente.";
    if (!f.unidade.trim()) e.unidade = "Informe a unidade (ex.: Torre A, 1203).";
    if (!f.dataVenda) e.dataVenda = "Informe a data da venda.";
    else if (f.dataVenda > hojeIso()) e.dataVenda = "A data da venda não pode ser futura.";
    if (!Number(f.centavos)) e.valor = "Informe o valor da venda.";
    setErros(e);
    setErroGeral("");
    if (Object.keys(e).length) return;

    setEnviando(true);
    try {
      onCriada(await criarVenda({
        empreendimentoId: f.empreendimentoId, clienteId: f.clienteId, valor: Number(f.centavos) / 100,
        unidade: f.unidade.trim(), dataVenda: f.dataVenda,
      }));
    } catch (err) {
      setErros(err.fieldErrors ?? {});
      setErroGeral(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Folha titulo="Lançar venda" onClose={onClose}>
      <form onSubmit={enviar} noValidate className="space-y-3.5">
        <p className="text-[13px] text-ink-2">A venda entra como <strong className="text-ink">aguardando</strong> e só soma no VGV depois que o seu gerente confirmar.</p>
        <Campo rotulo="Empreendimento" erro={erros.empreendimentoId}>
          <select value={f.empreendimentoId} onChange={(e) => setF((s) => ({ ...s, empreendimentoId: e.target.value }))} className={`${CAMPO} ${borda("empreendimentoId")}`}>
            <option value="">Escolha o empreendimento</option>
            {empreendimentos.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
          </select>
        </Campo>
        <Campo rotulo="Cliente" erro={erros.clienteId}>
          <select value={f.clienteId} onChange={(e) => setF((s) => ({ ...s, clienteId: e.target.value }))} className={`${CAMPO} ${borda("clienteId")}`}>
            <option value="">{clientes === null ? "Carregando clientes…" : clientes.length ? "Escolha o cliente" : "Nenhum cliente cadastrado"}</option>
            {(clientes ?? []).map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </Campo>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Campo rotulo="Unidade" erro={erros.unidade}>
            <input value={f.unidade} maxLength={40} placeholder="Ex.: Torre A, 1203" onChange={(e) => setF((s) => ({ ...s, unidade: e.target.value }))} className={`${CAMPO} ${borda("unidade")}`} />
          </Campo>
          <Campo rotulo="Data da venda" erro={erros.dataVenda}>
            <input type="date" value={f.dataVenda} max={hojeIso()} onChange={(e) => setF((s) => ({ ...s, dataVenda: e.target.value }))} className={`${CAMPO} ${borda("dataVenda")} scheme-dark`} />
          </Campo>
        </div>
        <Campo rotulo="Valor da venda" erro={erros.valor}>
          <input inputMode="numeric" placeholder="R$ 0,00" value={moeda(f.centavos)} onChange={(e) => setF((s) => ({ ...s, centavos: soDigitos(e.target.value).slice(0, 12) }))} className={`${CAMPO} ${borda("valor")}`} />
        </Campo>
        {erroGeral && <p role="alert" className="text-xs text-danger">{erroGeral}</p>}
        <button type="submit" disabled={enviando} className="h-12 w-full rounded-xl bg-gold-gradient text-sm font-semibold text-[#1a1408] transition hover:brightness-110 disabled:opacity-60">
          {enviando ? "Enviando..." : "Enviar para confirmação"}
        </button>
      </form>
    </Folha>
  );
}

function Venda({ v, indice, decide, mostrarCorretor, onDecidir }) {
  const [acao, setAcao] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const st = STATUS[v.status] ?? STATUS.pendente;
  // Para o corretor fica claro de quem depende a venda pendente.
  const rotulo = !decide && v.status === "pendente" ? "Aguardando gerente" : st.rotulo;

  async function aplicar() {
    setSalvando(true);
    try {
      await onDecidir(v.id, acao);
    } catch {
    } finally {
      setSalvando(false);
      setAcao(null);
    }
  }

  return (
    <li style={{ animationDelay: `${Math.min(indice, 6) * 50}ms` }} className="animate-fade-up min-w-0 space-y-3 rounded-2xl border border-line bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xl font-semibold text-gold">{brl(v.valor)}</p>
          <p className="truncate text-sm font-medium">
            {v.empreendimento?.nome ?? "Empreendimento removido"}{v.unidade ? <span className="font-normal text-ink-2"> · {v.unidade}</span> : null}
          </p>
          <p className="truncate text-[13px] text-ink-2">
            {v.cliente?.nome ?? "Cliente não informado"}{mostrarCorretor && v.corretor?.nome ? ` · ${v.corretor.nome}` : ""}
          </p>
          {v.da_base && <p className="text-[12px] text-ink-3">Venda da base{mostrarCorretor && v.corretor_anterior?.nome ? ` · antes com ${v.corretor_anterior.nome}` : ""}</p>}
        </div>
        <div className="shrink-0 text-right">
          <Selo tom={st.tom}>{rotulo}</Selo>
          <p className="mt-1.5 text-xs text-ink-3" title={v.data_venda ? `Lançada em ${dataCurta(v.criado_em)}` : "Data em que a venda foi lançada"}>
            {dataCurta(v.data_venda ?? v.criado_em)}
          </p>
        </div>
      </div>

      {decide && v.status === "pendente" && (
        acao ? (
          <div className="animate-fade-in space-y-2">
            <p className="text-[13px] text-ink-2">
              {acao === "confirmada" ? `Confirmar a venda de ${brl(v.valor)}? Ela passa a somar no VGV.` : "Recusar esta venda? Ela não soma no VGV."}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setAcao(null)} className="h-12 rounded-xl border border-line text-sm text-ink-2">Voltar</button>
              <button type="button" disabled={salvando} onClick={aplicar}
                className={`h-12 rounded-xl text-sm font-semibold disabled:opacity-60 ${acao === "confirmada" ? "bg-gold-gradient text-[#1a1408]" : "bg-danger text-white"}`}>
                {salvando ? "Salvando..." : acao === "confirmada" ? "Confirmar" : "Recusar"}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setAcao("recusada")} className="h-12 rounded-xl border border-danger/40 text-sm font-medium text-danger transition-colors hover:bg-danger/10">Recusar</button>
            <button type="button" onClick={() => setAcao("confirmada")} className="h-12 rounded-xl bg-gold-gradient text-sm font-semibold text-[#1a1408] transition hover:brightness-110">Confirmar</button>
          </div>
        )
      )}
    </li>
  );
}

export default function VendasPage() {
  usePageTitle("Vendas");
  const { user } = useOutletContext();
  const ehCorretor = user.cargo === "corretor";
  // Diretor acompanha a própria diretoria, mas quem confirma é o gerente (ou o admin).
  const decide = user.cargo === "admin" || user.cargo === "gerente";
  const [params, setParams] = useSearchParams();
  const clienteInicial = params.get("cliente") ?? "";
  const empreendimentoInicial = params.get("empreendimento") ?? "";

  const [vendas, setVendas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [filtro, setFiltro] = useState("");
  const [busca, setBusca] = useState("");
  const [lancando, setLancando] = useState(ehCorretor && Boolean(clienteInicial));
  const [daBase, setDaBase] = useState(false);
  const filtroDefinido = useRef(false);

  useEffect(() => {
    let ativo = true;
    listarVendas()
      .then((l) => {
        if (!ativo) return;
        setVendas(l);
        if (!filtroDefinido.current) {
          filtroDefinido.current = true;
          if (decide && l.some((v) => v.status === "pendente")) setFiltro("pendente");
        }
      })
      .catch((e) => ativo && setErro(e.message))
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, [decide]);

  const fecharLancamento = useCallback(() => {
    setLancando(false);
    setParams({}, { replace: true });
  }, [setParams]);

  const decidir = useCallback(async (id, status) => {
    setErro("");
    try {
      const atualizada = await decidirVenda(id, status);
      setVendas((l) => l.map((v) => (v.id === id ? atualizada : v)));
    } catch (e) {
      setErro(e.message);
      throw e;
    }
  }, []);

  const por = (s) => vendas.filter((v) => v.status === s);
  const confirmadas = por("confirmada");
  const pendentes = por("pendente");
  const soma = (l) => l.reduce((t, v) => t + Number(v.valor), 0);

  const visiveis = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return vendas.filter(
      (v) => (!filtro || v.status === filtro) && (!q || `${v.corretor?.nome ?? ""} ${v.cliente?.nome ?? ""} ${v.empreendimento?.nome ?? ""} ${v.unidade ?? ""}`.toLowerCase().includes(q)),
    );
  }, [vendas, filtro, busca]);

  const filtros = [["", "Todas", vendas.length], ["pendente", "Aguardando", pendentes.length], ["confirmada", "Confirmadas", confirmadas.length], ["recusada", "Recusadas", por("recusada").length]];

  return (
    <div className="space-y-5">
      <div className="animate-fade-up flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="pb-eyebrow">Resultados comerciais</p>
          <h1 className="text-xl font-semibold">Vendas</h1>
          <p className="text-[13px] text-ink-2">
            {ehCorretor ? "Lance suas vendas e acompanhe a confirmação." : user.cargo === "gerente" ? "Confirme as vendas da sua equipe." : user.cargo === "diretor" ? "Vendas das equipes da sua diretoria. Quem confirma é o gerente." : "Confirme as vendas: só as confirmadas somam no VGV."}
          </p>
        </div>
        {ehCorretor && (
          <button type="button" onClick={() => setLancando(true)} className="inline-flex h-11 items-center gap-2 rounded-xl bg-gold-gradient px-5 text-sm font-semibold text-[#1a1408] transition hover:brightness-110">
            <Icon name="chart" className="size-4.5" /> Lançar venda
          </button>
        )}
        {user.cargo === "gerente" && (
          <button type="button" onClick={() => setDaBase(true)} className="inline-flex h-11 items-center gap-2 rounded-xl bg-gold-gradient px-5 text-sm font-semibold text-[#1a1408] transition hover:brightness-110">
            <Icon name="chart" className="size-4.5" /> Venda da base
          </button>
        )}
      </div>

      {erro && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">{erro}</p>}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 [&>*:first-child]:col-span-2 sm:[&>*:first-child]:col-span-1">
        <Indicador rotulo="VGV confirmado" destaque atraso={0} rodape={`${confirmadas.length} ${confirmadas.length === 1 ? "venda confirmada" : "vendas confirmadas"}`}>
          <Contagem valor={soma(confirmadas)} formato={(n) => brl(n)} />
        </Indicador>
        {/* Só aparecem quando há venda nesse status: zerados, repetiam o número das abas logo abaixo. */}
        {pendentes.length > 0 && (
          <Indicador rotulo="Aguardando confirmação" atraso={70} rodape={brl(soma(pendentes))}>
            <Contagem valor={pendentes.length} />
          </Indicador>
        )}
        {por("recusada").length > 0 && (
          <Indicador rotulo="Recusadas" atraso={140} rodape={brl(soma(por("recusada")))}>
            <Contagem valor={por("recusada").length} />
          </Indicador>
        )}
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por status">
        {filtros.map(([k, rotulo, n]) => (
          <button key={k || "todas"} type="button" onClick={() => setFiltro(k)} aria-pressed={filtro === k}
            className={`flex h-11 shrink-0 items-center gap-2 rounded-xl border px-4 text-sm transition-colors ${filtro === k ? "border-gold bg-gold/15 text-gold" : "border-line text-ink-2 hover:text-ink"}`}>
            {rotulo} <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs">{n}</span>
          </button>
        ))}
      </div>

      {decide && vendas.length > 0 && (
        <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Corretor, cliente, empreendimento ou unidade" aria-label="Buscar" className={`${CAMPO} border-line focus:border-gold`} />
      )}

      {carregando ? (
        <div className="grid gap-3 lg:grid-cols-2" aria-busy="true">{[0, 1, 2, 3].map((i) => <div key={i} className="h-32 animate-pulse rounded-2xl bg-card" />)}</div>
      ) : visiveis.length === 0 ? (
        <Vazio>
          {vendas.length === 0
            ? ehCorretor ? "Você ainda não lançou nenhuma venda." : "Nenhuma venda lançada ainda."
            : "Nenhuma venda com esse filtro."}
          {ehCorretor && vendas.length === 0 && <button type="button" onClick={() => setLancando(true)} className="ml-1 inline-flex min-h-11 items-center text-gold hover:underline">Lançar a primeira</button>}
        </Vazio>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {visiveis.map((v, i) => <Venda key={v.id} v={v} indice={i} decide={decide} mostrarCorretor={!ehCorretor} onDecidir={decidir} />)}
        </ul>
      )}

      {daBase && <VendaDaBase onClose={() => setDaBase(false)} onRegistrada={(nova) => { setVendas((l) => [nova, ...l]); setFiltro(""); setDaBase(false); }} />}

      {lancando && (
        <LancarVenda clienteInicial={clienteInicial} empreendimentoInicial={empreendimentoInicial} onClose={fecharLancamento} onCriada={(nova) => { setVendas((l) => [nova, ...l]); setFiltro(""); fecharLancamento(); }} />
      )}
    </div>
  );
}