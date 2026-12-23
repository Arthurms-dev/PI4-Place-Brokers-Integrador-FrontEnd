import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { CAMPO, Campo, Folha, Vazio } from "@/components/admin/equipe/ui";
import { AprovarClientes } from "@/components/clientes/AprovarClientes";
import { BarraDeFiltros } from "@/components/ui/BarraDeFiltros";
import { useFichaAberta } from "@/hooks/useFichaAberta";
import { usePageTitle } from "@/hooks/usePageTitle";
import { listarMembros } from "@/services/admin/equipe";
import { criarCliente, listarClientes } from "@/services/meusLeads";
import { listarVendas } from "@/services/vendas";
import { brl } from "@/lib/format";

const dataCurta = (iso) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
const digitos = (v = "") => v.replace(/\D/g, "");
function mascarar(v) {
  const d = digitos(v).slice(0, 11);
  if (d.length <= 2) return d ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}
const zap = (tel, nome) => `https://wa.me/55${digitos(tel)}?text=${encodeURIComponent(`Olá, ${nome}! Aqui é da Place Brokers.`)}`;

function NovoCliente({ corretores, onClose, onCriado }) {
  const [f, setF] = useState({ nome: "", telefone: "", email: "", corretorId: "", observacoes: "" });
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState("");
  const [enviando, setEnviando] = useState(false);
  const set = (c) => (e) => setF((s) => ({ ...s, [c]: c === "telefone" ? mascarar(e.target.value) : e.target.value }));
  const borda = (c) => (erros[c] ? "border-danger" : "border-line focus:border-gold");

  async function enviar(ev) {
    ev.preventDefault();
    const e = {};
    if (!f.nome.trim()) e.nome = "Informe o nome.";
    if (digitos(f.telefone).length < 10) e.telefone = "Informe o telefone com DDD.";
    if (!f.corretorId) e.corretorId = "Escolha o corretor responsável.";
    setErros(e);
    setErroGeral("");
    if (Object.keys(e).length) return;
    setEnviando(true);
    try {
      onCriado(await criarCliente(f));
    } catch (err) {
      setErros(err.fieldErrors ?? {});
      setErroGeral(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Folha titulo="Cadastrar cliente" onClose={onClose}>
      <form onSubmit={enviar} noValidate className="space-y-3.5">
        <Campo rotulo="Nome" erro={erros.nome}><input value={f.nome} onChange={set("nome")} autoComplete="off" className={`${CAMPO} ${borda("nome")}`} /></Campo>
        <Campo rotulo="WhatsApp (com DDD)" erro={erros.telefone}><input value={f.telefone} onChange={set("telefone")} inputMode="tel" placeholder="(81) 99999-9999" className={`${CAMPO} ${borda("telefone")}`} /></Campo>
        <Campo rotulo="E-mail (opcional)" erro={erros.email}><input type="email" value={f.email} onChange={set("email")} autoComplete="off" className={`${CAMPO} ${borda("email")}`} /></Campo>
        <Campo rotulo="Corretor responsável" erro={erros.corretorId}>
          <select value={f.corretorId} onChange={set("corretorId")} className={`${CAMPO} ${borda("corretorId")}`}>
            <option value="">Escolha o corretor</option>
            {corretores.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </Campo>
        <Campo rotulo="Observações (opcional)"><textarea value={f.observacoes} onChange={set("observacoes")} rows={3} className="w-full rounded-xl border border-line bg-card-2 px-3.5 py-3 text-sm outline-none focus:border-gold scheme-dark" /></Campo>
        {erroGeral && <p role="alert" className="text-xs text-danger">{erroGeral}</p>}
        <button type="submit" disabled={enviando} className="h-12 w-full rounded-xl bg-gold-gradient text-sm font-semibold text-[#1a1408] transition hover:brightness-110 disabled:opacity-60">{enviando ? "Salvando..." : "Salvar cliente"}</button>
      </form>
    </Folha>
  );
}

const POR_VEZ = 40;
const STATUS_VENDA = { pendente: "aguardando confirmação", confirmada: "confirmada", recusada: "recusada" };
const somaConfirmada = (vendas = []) => vendas.filter((v) => v.status === "confirmada").reduce((t, v) => t + Number(v.valor), 0);

function Ficha({ c, corretor, vendas, onVoltar }) {
  return (
    <article aria-label={`Ficha de ${c.nome}`} className="rounded-3xl bg-card p-5 sm:p-7">
      <button type="button" onClick={onVoltar} className="-ml-2 mb-2 inline-flex min-h-11 items-center gap-1.5 px-2 text-[15px] text-ink-2 hover:text-ink lg:hidden">
        <Icon name="chevronLeft" className="size-4" /> Clientes
      </button>
      <h2 className="text-2xl font-bold tracking-tight">{c.nome}</h2>
      <p className="mt-1 text-[15px] text-ink-2">Com {corretor}, cadastrado em {dataCurta(c.criadoEm)}</p>
      {c.telefone ? (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <span className="mr-auto select-all text-[1.375rem] font-bold tabular-nums tracking-tight">{mascarar(c.telefone)}</span>
          <a href={zap(c.telefone, c.nome)} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 text-[15px] font-bold text-[#06210f] transition hover:brightness-110 max-sm:w-full">
            <Icon name="messageCircle" className="size-5" /> WhatsApp
          </a>
        </div>
      ) : <p className="mt-5 text-[15px] text-ink-2">Sem telefone</p>}
      {c.email && <p className="mt-3 break-all text-[15px] text-ink-2">{c.email}</p>}
      {c.observacoes && <p className="mt-4 whitespace-pre-line rounded-2xl bg-card-2 p-4 text-[15px] leading-relaxed text-ink-2">{c.observacoes}</p>}
      {vendas.length > 0 && (
        <section className="mt-6 border-t border-line pt-4">
          <h3 className="text-base font-bold">Compras</h3>
          <ul className="divide-y divide-line-soft">
            {vendas.map((v) => (
              <li key={v.id} className="flex items-baseline justify-between gap-4 py-2.5 text-[15px]">
                <span className="min-w-0"><b className="block truncate font-semibold">{v.empreendimento?.nome ?? "Empreendimento"}</b><span className="text-ink-2">{STATUS_VENDA[v.status]}</span></span>
                <b className="shrink-0 font-semibold tabular-nums">{brl(v.valor)}</b>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}

export default function ClientesPage() {
  usePageTitle("Clientes");
  const [clientes, setClientes] = useState([]);
  const [vendas, setVendas] = useState([]);
  const [corretores, setCorretores] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [busca, setBusca] = useState("");
  const [corretorId, setCorretorId] = useState("");
  const [novo, setNovo] = useState(false);
  const [limite, setLimite] = useState(POR_VEZ);

  useEffect(() => {
    let ativo = true;
    Promise.all([listarClientes(), listarVendas().catch(() => []), listarMembros().catch(() => [])])
      .then(([c, v, m]) => {
        if (!ativo) return;
        setClientes(c);
        setVendas(v);
        setCorretores(m.filter((x) => x.cargo === "corretor" && x.status === "aprovado" && x.ativo));
      })
      .catch((e) => ativo && setErro(e.message))
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, []);

  // O nome vem da própria API; a lista de corretores ativos só cobre quem está ativo hoje
  // (cliente de corretor desativado aparecia como "Corretor: —" mesmo com venda confirmada).
  const nomeDoCorretor = useCallback(
    (c) => c.corretor?.nome ?? corretores.find((x) => x.id === (c.corretorId ?? c.corretor?.id))?.nome ?? "sem corretor",
    [corretores],
  );
  const vendasDoCliente = useMemo(() => {
    const m = new Map();
    for (const v of vendas) if (v.cliente_id) m.set(v.cliente_id, [...(m.get(v.cliente_id) ?? []), v]);
    return m;
  }, [vendas]);

  const visiveis = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return clientes.filter((c) => (!corretorId || (c.corretorId ?? c.corretor?.id) === corretorId) && (!q || `${c.nome} ${c.email ?? ""} ${c.telefone ?? ""}`.toLowerCase().includes(q)));
  }, [clientes, busca, corretorId]);

  const { ativo, noCelular, abrir, fechar } = useFichaAberta(visiveis, "cliente");

  function exportar() {
    const linhas = [["Nome", "Telefone", "E-mail", "Corretor", "Cadastrado em", "Vendas confirmadas (R$)"]];
    for (const c of visiveis) {
      const total = (vendasDoCliente.get(c.id) ?? []).filter((v) => v.status === "confirmada").reduce((t, v) => t + Number(v.valor), 0);
      linhas.push([c.nome, c.telefone ?? "", c.email ?? "", nomeDoCorretor(c), new Date(c.criadoEm).toLocaleDateString("pt-BR"), total.toFixed(2).replace(".", ",")]);
    }
    const csv = "\uFEFF" + linhas.map((l) => l.map((x) => `"${String(x).replaceAll('"', '""')}"`).join(";")).join("\r\n");
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })), download: "clientes.csv" });
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const escondeNoCelular = noCelular ? "max-lg:hidden" : "";

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div className={`flex flex-wrap items-end justify-between gap-3 ${escondeNoCelular}`}>
        <div>
          <h1>Clientes</h1>
          <p className="mt-1 text-[15px] text-ink-2">{carregando ? "Carregando a carteira." : `${clientes.length} ${clientes.length === 1 ? "cliente" : "clientes"} na carteira de todos os corretores.`}</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={exportar} disabled={!visiveis.length} className="h-11 rounded-xl border border-line px-4 text-[15px] text-ink-2 transition-colors hover:text-ink disabled:opacity-40">Baixar planilha</button>
          <button type="button" onClick={() => setNovo(true)} className="h-11 rounded-xl bg-gold-gradient px-5 text-[15px] font-semibold text-[#1a1408] transition hover:brightness-105">Cadastrar</button>
        </div>
      </div>

      <div className={`empty:hidden ${escondeNoCelular}`}>
        <AprovarClientes onDecidido={(id, aprovado) => { if (!aprovado) setClientes((l) => l.filter((c) => c.id !== id)); }} />
      </div>

      {erro && <p role="alert" className="rounded-2xl bg-danger/15 px-5 py-4 text-[15px]">{erro}</p>}

      <div className={escondeNoCelular}>
        <BarraDeFiltros busca={busca} onBusca={setBusca} placeholder="Nome, e-mail ou telefone" ativos={corretorId ? 1 : 0}>
          <select value={corretorId} onChange={(e) => setCorretorId(e.target.value)} aria-label="Corretor" className={`${CAMPO} border-line`}>
            <option value="">Todos os corretores</option>
            {corretores.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </BarraDeFiltros>
      </div>

      {carregando ? (
        <div className="space-y-2" aria-busy="true">{[0, 1, 2, 3].map((i) => <div key={i} className="h-16 animate-pulse rounded-2xl bg-card" />)}</div>
      ) : !ativo ? (
        <Vazio>{clientes.length === 0 ? "Nenhum cliente cadastrado ainda." : "Nenhum cliente com esses filtros."}</Vazio>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
          <div className={escondeNoCelular}>
            <ul className="divide-y divide-line">
              {visiveis.slice(0, limite).map((c) => {
                const total = somaConfirmada(vendasDoCliente.get(c.id));
                return (
                  <li key={c.id}>
                    <button type="button" onClick={() => abrir(c)} aria-current={c.id === ativo.id ? "true" : undefined}
                      className={`flex w-full items-center justify-between gap-4 rounded-xl px-3 py-3 text-left transition-colors hover:bg-card max-lg:px-0 ${c.id === ativo.id ? "lg:bg-card" : ""}`}>
                      <span className="min-w-0">
                        <b className="block truncate text-base font-semibold">{c.nome}</b>
                        <span className="block truncate text-[15px] text-ink-2">Com {nomeDoCorretor(c)}</span>
                      </span>
                      <span className="shrink-0 text-right text-[15px] tabular-nums text-ink-2">{total > 0 ? <b className="font-semibold text-ink">{brl(total)}</b> : dataCurta(c.criadoEm)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {visiveis.length > limite && (
              <button type="button" onClick={() => setLimite((n) => n + POR_VEZ)} className="mt-3 min-h-11 text-[15px] text-ink-2 underline decoration-line underline-offset-4 hover:text-ink">
                Mostrar mais ({visiveis.length - limite})
              </button>
            )}
          </div>
          <div className={`lg:sticky lg:top-24 lg:self-start ${noCelular ? "" : "max-lg:hidden"}`}>
            <Ficha key={ativo.id} c={ativo} corretor={nomeDoCorretor(ativo)} vendas={vendasDoCliente.get(ativo.id) ?? []} onVoltar={fechar} />
          </div>
        </div>
      )}

      {novo && <NovoCliente corretores={corretores} onClose={() => setNovo(false)} onCriado={(c) => { setClientes((l) => [c, ...l]); setNovo(false); }} />}
    </div>
  );
}