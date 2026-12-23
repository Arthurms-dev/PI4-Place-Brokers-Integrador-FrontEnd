import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useAsyncData } from "@/hooks/useAsyncData";
import { FichaDoLead } from "@/components/corretor/FichaDoLead";
import { ListaDeLeads } from "@/components/corretor/ListaDeLeads";
import { useAgora } from "@/components/leads/AtendimentoLead";
import { AceiteLead } from "@/components/leads/AceiteLead";
import { esperandoAceite } from "@/lib/aceite";
import { linkWhatsApp } from "@/lib/atendimento";
import { filaDeLeads } from "@/lib/filaLeads";
import { listarEmpreendimentos } from "@/services/empreendimentos";
import { listarRetornos } from "@/services/leadAtividades";
import { atualizarStatusLead, criarCliente, levarLeadParaCarteira, listarClientes, listarMeusLeads } from "@/services/meusLeads";
import { listarVendas, listarVendasPerdidas } from "@/services/vendas";
import { brl } from "@/lib/format";
import { interesseDoLead } from "@/lib/precoCatalogo";

const ATIVOS = ["novo", "em_atendimento"];
const VAZIO = {
  abertos: "Nenhum lead em aberto agora. Quando a roleta ou o gerente te passar um contato, ele aparece aqui.",
  convertido: "Nenhum lead virou cliente ainda.",
  perdido: "Nenhum lead perdido.",
};

const digitos = (v = "") => v.replace(/\D/g, "");
function mascarar(v) {
  const d = digitos(v).slice(0, 11);
  if (d.length <= 2) return d ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}
const dataCurta = (iso) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });

const LINK = "inline-flex min-h-11 items-center text-[15px] text-ink-2 underline decoration-line underline-offset-4 hover:text-ink";
const CAMPO = "h-12 w-full rounded-xl border bg-card-2 px-3.5 text-sm text-ink outline-none transition-colors placeholder:text-ink-3 scheme-dark";

function BotaoZap({ telefone }) {
  return (
    <a
      href={linkWhatsApp(telefone)}
      target="_blank"
      rel="noreferrer"
      className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 text-[15px] font-bold text-[#06210f] transition hover:brightness-110"
    >
      <Icon name="messageCircle" className="size-4.5" /> WhatsApp
    </a>
  );
}

function CadastrarClienteModal({ onClose, onCriado }) {
  const [f, setF] = useState({ nome: "", telefone: "", email: "", observacoes: "" });
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState("");
  const [enviando, setEnviando] = useState(false);
  const set = (campo) => (e) => setF((s) => ({ ...s, [campo]: campo === "telefone" ? mascarar(e.target.value) : e.target.value }));

  useEffect(() => {
    const aoTeclar = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [onClose]);

  async function enviar(ev) {
    ev.preventDefault();
    const e = {};
    if (!f.nome.trim()) e.nome = "Informe o nome.";
    if (digitos(f.telefone).length < 10) e.telefone = "Informe o telefone com DDD.";
    if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = "E-mail inválido.";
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

  const borda = (campo) => (erros[campo] ? "border-danger" : "border-line focus:border-gold");

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form
        onSubmit={enviar}
        noValidate
        className="animate-fade-up max-h-[94dvh] w-full space-y-3.5 overflow-y-auto rounded-t-3xl border border-line bg-card p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:max-w-md sm:rounded-3xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Cadastrar cliente</h2>
            <p className="mt-1 text-[13px] text-ink-2">O cliente entra na sua carteira e, depois que o seu gerente aprovar, já pode receber visita e venda.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar" className="grid size-11 shrink-0 place-items-center rounded-full border border-line text-ink-2 hover:border-gold hover:text-ink">
            <Icon name="x" className="size-5" />
          </button>
        </div>

        {[
          ["nome", "Nome", "text", "name"],
          ["telefone", "WhatsApp (com DDD)", "tel", "tel"],
          ["email", "E-mail (opcional)", "email", "email"],
        ].map(([campo, rotulo, tipo, auto]) => (
          <label key={campo} className="block text-sm text-ink-2">
            {rotulo}
            <input type={tipo} autoComplete={auto} value={f[campo]} onChange={set(campo)} placeholder={campo === "telefone" ? "(81) 99999-9999" : undefined} className={`${CAMPO} mt-1.5 ${borda(campo)}`} />
            {erros[campo] && <span className="mt-1 block text-sm text-danger">{erros[campo]}</span>}
          </label>
        ))}
        <label className="block text-sm text-ink-2">
          Observações (opcional)
          <textarea value={f.observacoes} onChange={set("observacoes")} rows={3} className="mt-1.5 w-full rounded-xl border border-line bg-card-2 px-3.5 py-3 text-sm text-ink outline-none focus:border-gold scheme-dark" />
        </label>

        {erroGeral && <p role="alert" className="text-xs text-danger">{erroGeral}</p>}
        <button type="submit" disabled={enviando} className="h-12 w-full rounded-xl bg-gold-gradient text-sm font-semibold text-[#1a1408] transition hover:brightness-110 disabled:opacity-60">
          {enviando ? "Salvando..." : "Salvar cliente"}
        </button>
      </form>
    </div>
  );
}

const VENDA = {
  confirmada: ["text-ok", "Venda confirmada"],
  pendente: ["text-gold", "Venda aguardando"],
  recusada: ["text-[#ff9d94]", "Venda recusada"],
};

function VendasDoCliente({ vendas = [] }) {
  return vendas.map((v) => {
    const [cls, rotulo] = VENDA[v.status] ?? VENDA.pendente;
    return (
      <p key={v.id} className="text-[15px] text-ink-2">
        <b className={`font-semibold ${cls}`}>{rotulo}:</b> {brl(v.valor)}{v.empreendimento?.nome ? `, ${v.empreendimento.nome}` : ""}
      </p>
    );
  });
}

export default function MeusLeadsPage({ abrirCadastro = false }) {
  usePageTitle("Meus leads");
  const [aba, setAba] = useState("abertos");
  const [leads, setLeads] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [vendas, setVendas] = useState([]);
  const [perdidas, setPerdidas] = useState([]);
  const [retornos, setRetornos] = useState({});
  const [params, setParams] = useSearchParams();
  const [primeiro, setPrimeiro] = useState(null);
  const agora = useAgora();
  const { data: empreendimentos } = useAsyncData(listarEmpreendimentos);
  const fotos = useMemo(() => new Map((empreendimentos ?? []).map((e) => [String(e.id), e.capa_url])), [empreendimentos]);
  const fotoDe = (e) => fotos.get(String(e?.id));
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const navigate = useNavigate();
  const [modal, setModal] = useState(abrirCadastro);
  useEffect(() => {
    if (abrirCadastro) setModal(true);
  }, [abrirCadastro]);
  const fecharModal = useCallback(() => {
    setModal(false);
    if (abrirCadastro) navigate("/corretor/leads", { replace: true });
  }, [abrirCadastro, navigate]);
  const [salvando, setSalvando] = useState(null);
  const [agendando, setAgendando] = useState(null);

  // Lead → visita: garante o cliente na carteira e abre a Agenda já preenchida.
  const agendarVisita = useCallback(async (lead) => {
    setErro("");
    setAgendando(lead.id);
    try {
      const cliente = await levarLeadParaCarteira(lead.id);
      setClientes((lista) => (lista.some((c) => c.id === cliente.id) ? lista : [cliente, ...lista]));
      if (lead.status === "novo") setLeads((lista) => lista.map((l) => (l.id === lead.id ? { ...l, status: "em_atendimento" } : l)));
      const q = new URLSearchParams({ novo: "1", cliente: cliente.id });
      if (lead.empreendimento?.id) q.set("empreendimento", lead.empreendimento.id);
      if (cliente.leadOrigem?.id === lead.id) q.set("lead", lead.id);
      navigate(`/corretor/agenda?${q}`);
    } catch (e) {
      setErro(e.message);
    } finally {
      setAgendando(null);
    }
  }, [navigate]);

  useEffect(() => {
    let ativo = true;
    Promise.all([listarMeusLeads(), listarClientes(), listarVendas().catch(() => []), listarRetornos().catch(() => []), listarVendasPerdidas().catch(() => [])])
      .then(([l, c, v, r, p]) => ativo && (setPerdidas(p), setLeads(l), setClientes(c), setVendas(v), setRetornos(Object.fromEntries(r.map((x) => [x.leadId, x])))))
      .catch((e) => ativo && setErro(e.message))
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, []);

  // Lead da roleta tem 10 minutos para ser aceito: a lista se atualiza sozinha enquanto a tela está aberta.
  useEffect(() => {
    const atualizar = () => {
      if (document.visibilityState === "hidden") return;
      listarMeusLeads().then(setLeads).catch(() => {});
    };
    const t = setInterval(atualizar, 30 * 1000);
    document.addEventListener("visibilitychange", atualizar);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", atualizar);
    };
  }, []);

  const mudarStatus = useCallback(async (id, status) => {
    setErro("");
    setSalvando(id);
    try {
      const atualizado = await atualizarStatusLead(id, status);
      setLeads((lista) => lista.map((l) => (l.id === id ? atualizado : l)));
    } catch (e) {
      setErro(e.message);
    } finally {
      setSalvando(null);
    }
  }, []);

  // Lead aceito volta com o contato; lead que venceu e foi para outro corretor sai da lista.
  const aceitou = useCallback((lead) => {
    setLeads((lista) => lista.map((l) => (l.id === lead.id ? lead : l)));
    setAba("abertos");
    setParams({ lead: lead.id }, { replace: true });
  }, [setParams]);
  const perdeu = useCallback((lead, mensagem) => {
    setLeads((lista) => lista.filter((l) => l.id !== lead.id));
    setErro(mensagem);
  }, []);

  const vendasPorCliente = useMemo(() => {
    const mapa = new Map();
    for (const v of vendas) if (v.cliente_id) mapa.set(v.cliente_id, [...(mapa.get(v.cliente_id) ?? []), v]);
    return mapa;
  }, [vendas]);

  const abertos = leads.filter((l) => ATIVOS.includes(l.status));
  const paraAceitar = abertos.filter(esperandoAceite);
  const abas = [
    ["abertos", "Em aberto", abertos.length],
    ["clientes", "Minha carteira", clientes.length],
    ["convertido", "Convertidos", leads.filter((l) => l.status === "convertido").length],
    ["perdido", "Perdidos", leads.filter((l) => l.status === "perdido").length],
    ...(perdidas.length ? [["perdidas", "Vendidos por outro", perdidas.length]] : []),
  ];
  const abaDeLeads = aba in VAZIO;

  // Em aberto vem na ordem do que fazer; os encerrados, do mais recente para o mais antigo.
  const grupos = aba === "abertos"
    ? filaDeLeads(abertos.filter((l) => !esperandoAceite(l)), retornos, agora)
    : [{ id: aba, itens: leads.filter((l) => l.status === aba).map((lead) => ({ lead })) }];
  const visiveis = grupos.flatMap((g) => g.itens.map((i) => i.lead));
  // No computador há sempre uma ficha aberta; no celular, só depois do toque (?lead=).
  const escolhido = visiveis.find((l) => l.id === params.get("lead"));
  const ativo = escolhido ?? visiveis.find((l) => l.id === primeiro) ?? visiveis[0];
  if (!carregando && ativo && ativo.id !== primeiro) setPrimeiro(ativo.id); // não troca de ficha quando a ordem da lista muda
  const abrir = (lead) => {
    setParams({ lead: lead.id }, { replace: Boolean(escolhido) });
    if (!escolhido) window.scrollTo(0, 0);
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div className={`flex flex-wrap items-center justify-between gap-3 ${escolhido ? "max-lg:hidden" : ""}`}>
        <h1>Meus leads</h1>
        <button type="button" onClick={() => setModal(true)} className="inline-flex h-12 items-center gap-2.5 rounded-2xl border border-line px-5 text-[15px] font-semibold transition-colors hover:border-gold hover:text-gold">
          <Icon name="userPlus" className="size-5" /> Cadastrar cliente
        </button>
      </div>

      <div role="tablist" className={`-mx-4 flex gap-6 overflow-x-auto border-b border-line px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 ${escolhido ? "max-lg:hidden" : ""}`}>
        {abas.map(([id, rotulo, total]) => (
          <button key={id} type="button" role="tab" aria-selected={aba === id} onClick={() => setAba(id)}
            className={`-mb-px h-12 shrink-0 border-b-2 text-[15px] font-semibold transition-colors ${aba === id ? "border-gold text-ink" : "border-transparent text-ink-2 hover:text-ink"}`}>
            {rotulo} <span className="font-medium text-ink-3">{total}</span>
          </button>
        ))}
      </div>

      {erro && <p role="alert" className="rounded-2xl bg-danger/15 px-5 py-4 text-[15px]">{erro}</p>}
      {carregando && <p className="py-8 text-center text-[15px] text-ink-2">Carregando...</p>}

      {!carregando && paraAceitar.map((l) => (
        <section key={l.id} aria-label="Novo lead da roleta" className="rounded-3xl border border-gold/60 bg-gold/10 p-5 sm:px-7">
          <h2 className="text-xl font-bold tracking-tight">Novo lead da roleta: {interesseDoLead(l)}</h2>
          {l.atendidoAntes && <p className="mt-1 text-[15px] text-gold">Este cliente já foi atendido antes.</p>}
          <div className="mt-3"><AceiteLead lead={l} onAceito={aceitou} onPerdido={perdeu} /></div>
        </section>
      ))}

      {!carregando && abaDeLeads && (visiveis.length === 0 ? (
        !(aba === "abertos" && paraAceitar.length) && <p className="rounded-3xl bg-card px-6 py-8 text-[15px] text-ink-2">{VAZIO[aba]}</p>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,23rem)_minmax(0,1fr)]">
          <div className={escolhido ? "max-lg:hidden" : ""}>
            <ListaDeLeads grupos={grupos} fotoDe={fotoDe} ativoId={ativo.id} onAbrir={abrir} onIniciarAtendimento={(l) => mudarStatus(l.id, "em_atendimento")} />
          </div>
          <div className={`lg:sticky lg:top-24 lg:self-start ${escolhido ? "" : "max-lg:hidden"}`}>
            <FichaDoLead
              key={ativo.id}
              lead={ativo}
              foto={fotoDe(ativo.empreendimento)}
              retorno={retornos[ativo.id]}
              agora={agora}
              agendando={agendando === ativo.id}
              salvando={salvando === ativo.id}
              onVoltar={() => setParams({}, { replace: true })}
              onAgendar={agendarVisita}
              onStatus={mudarStatus}
              onRetorno={(lead, r) => setRetornos((m) => ({ ...m, [lead.id]: r }))}
            />
          </div>
        </div>
      ))}

      {!carregando && aba === "clientes" && (
        clientes.length === 0 ? (
          <p className="rounded-3xl bg-card px-6 py-8 text-[15px] text-ink-2">
            Sua carteira está vazia.
            <button type="button" onClick={() => setModal(true)} className="ml-1 inline-flex min-h-11 items-center text-gold hover:underline">Cadastrar o primeiro cliente</button>
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {clientes.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-5 first:pt-0">
                <div className="min-w-0 flex-1 basis-72 space-y-1">
                  <h2 className="truncate text-lg font-bold">{c.nome}</h2>
                  <p className="truncate text-[15px] text-ink-2">{[mascarar(c.telefone ?? ""), c.email].filter(Boolean).join(", ")}</p>
                  {c.observacoes && <p className="text-[15px] text-ink-2">{c.observacoes}</p>}
                  {c.aguardaAprovacao && <p className="text-[15px] font-semibold text-gold">Aguardando a aprovação do gerente</p>}
                  <VendasDoCliente vendas={vendasPorCliente.get(c.id)} />
                </div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  {c.telefone && <BotaoZap telefone={c.telefone} />}
                  <Link to="/corretor/simulador" className={LINK}>Simular</Link>
                  {!c.aguardaAprovacao && <Link to={`/corretor/vendas?cliente=${c.id}`} className={LINK}>Lançar venda</Link>}
                </div>
              </li>
            ))}
          </ul>
        )
      )}

      {!carregando && aba === "perdidas" && (
        <ul className="divide-y divide-line">
          {perdidas.map((p) => (
            <li key={p.id} className="space-y-1 py-5 first:pt-0">
              <h2 className="text-lg font-bold">{p.cliente ?? "Cliente"}</h2>
              <p className="text-[15px] text-ink-2">
                {p.empreendimento ? `${p.empreendimento}, ` : ""}vendido por <b className="font-semibold text-ink">{p.vendidoPor}</b>{p.gerente ? `, gerente ${p.gerente}` : ""}, em {dataCurta(/^\d{4}-\d{2}-\d{2}$/.test(p.dataVenda) ? `${p.dataVenda}T12:00:00` : p.dataVenda)}
              </p>
            </li>
          ))}
        </ul>
      )}

      {modal && (
        <CadastrarClienteModal
          onClose={fecharModal}
          onCriado={(cliente) => {
            setClientes((lista) => [cliente, ...lista]);
            setAba("clientes");
            fecharModal();
          }}
        />
      )}
    </div>
  );
}
