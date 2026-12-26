import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Abas } from "@/components/ui/Abas";
import { Ficha, ParteDaFicha } from "@/components/ui/Ficha";
import { FotoImovel } from "@/components/ui/FotoImovel";
import { useFichaNoEndereco } from "@/hooks/useFichaNoEndereco";
import { useFotos } from "@/hooks/useFotos";
import { SIMULADOR_LIBERADO } from "@/lib/areas";
import { passosQueFaltam, quadroDeLeads } from "@/lib/etapasLead";
import { filaDeLeads, prazoFalado, vaiSairDaLista } from "@/lib/filaLeads";
import { LeadAtividades } from "@/components/leads/LeadAtividades";
import { AtendimentoLead, useAgora, useContatoLead } from "@/components/leads/AtendimentoLead";
import { CartaoLead } from "@/components/leads/CartaoLead";
import { QuadroLeads } from "@/components/leads/QuadroLeads";
import { MensagemLead } from "@/components/leads/MensagemLead";
import { AceiteLead } from "@/components/leads/AceiteLead";
import { esperandoAceite } from "@/lib/aceite";
import { chegadaDoLead, formatarTelefone, linkWhatsApp, urgencia } from "@/lib/atendimento";
import { listarRetornos } from "@/services/leadAtividades";
import { atualizarStatusLead, criarCliente, levarLeadParaCarteira, listarClientes, listarMeusLeads } from "@/services/meusLeads";
import { listarVendas, listarVendasPerdidas } from "@/services/vendas";
import { brl } from "@/lib/format";
import { interesseDoLead } from "@/lib/precoCatalogo";
import { CONTATO_RESPONDIDO, contarConversa } from "@/lib/contatoPendente";
import { EncerrarLead } from "@/components/leads/EncerrarLead";

const STATUS = {
  novo: { label: "Novo", cls: "bg-gold/15 text-gold" },
  em_atendimento: { label: "Em atendimento", cls: "bg-sky-500/15 text-sky-300" },
  convertido: { label: "Convertido", cls: "bg-emerald-500/15 text-emerald-300" },
};
const ATIVOS = ["novo", "em_atendimento"];

const digitos = (v = "") => v.replace(/\D/g, "");
function mascarar(v) {
  const d = digitos(v).slice(0, 11);
  if (d.length <= 2) return d ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}
const dataCurta = (iso) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });

const CAMPO = "h-12 w-full rounded-xl border bg-card-2 px-3.5 text-sm text-ink outline-none transition-colors placeholder:text-ink-3 scheme-dark";

function Badge({ status }) {
  const s = STATUS[status] ?? STATUS.novo;
  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${s.cls}`}>{s.label}</span>;
}

function BotaoZap({ telefone }) {
  return (
    <a
      href={linkWhatsApp(telefone)}
      target="_blank"
      rel="noreferrer"
      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 text-sm font-semibold text-[#06210f] transition hover:brightness-105"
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
            <p className="mt-1 text-sm text-ink-2">O cliente entra na sua carteira e, depois que o seu gerente aprovar, já pode receber visita e venda.</p>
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
          <label key={campo} className="block text-xs text-ink-2">
            {rotulo}
            <input type={tipo} autoComplete={auto} value={f[campo]} onChange={set(campo)} placeholder={campo === "telefone" ? "(81) 99999-9999" : undefined} className={`${CAMPO} mt-1.5 ${borda(campo)}`} />
            {erros[campo] && <span className="mt-1 block text-xs text-danger">{erros[campo]}</span>}
          </label>
        ))}
        <label className="block text-xs text-ink-2">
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
  confirmada: ["bg-emerald-500/15 text-emerald-300", "Venda confirmada"],
  pendente: ["bg-amber-500/15 text-amber-300", "Venda aguardando"],
  recusada: ["bg-danger/15 text-danger", "Venda recusada"],
};

function VendasDoCliente({ vendas = [] }) {
  if (!vendas.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {vendas.map((v) => {
        const [cls, rotulo] = VENDA[v.status] ?? VENDA.pendente;
        return (
          <span key={v.id} className={`rounded-full px-3 py-1 text-xs font-medium ${cls}`}>
            {rotulo} · {brl(v.valor)}{v.empreendimento?.nome ? ` · ${v.empreendimento.nome}` : ""}
          </span>
        );
      })}
    </div>
  );
}

// Abas de leads e o que dizer quando elas estão vazias.
const VAZIO = {
  abertos: "Nenhum lead em aberto agora.",
  convertido: "Nenhum lead convertido ainda.",
  inicio: "Você ainda não tem leads. Quando a roleta ou o gerente te passar um contato, ele aparece aqui.",
};

const TOM_DA_ESPERA = { ok: "ok", atencao: "aviso", atrasado: "urgente" };

function LeadNaLista({ lead, situacao, grupo, foto, onAbrir, onIniciarAtendimento }) {
  const registrarContato = useContatoLead(lead, onIniciarAtendimento);
  const tom = lead.status === "novo" ? TOM_DA_ESPERA[urgencia(chegadaDoLead(lead))] : grupo === "agora" ? "urgente" : grupo === "marcados" ? "aviso" : "neutro";
  return (
    <CartaoLead id={lead.id} foto={foto} nome={lead.nome} imovel={interesseDoLead(lead)} situacao={situacao.texto} tom={tom}
      nota={lead.atendidoAntes ? "Já foi atendido antes" : undefined}
      telefone={ATIVOS.includes(lead.status) ? lead.telefone : null} onAbrir={onAbrir} onContato={registrarContato} />
  );
}

function FichaDoLead({ lead, foto, retorno, agendando, onFechar, onAgendar, onStatus, onRetorno, onEncerrado }) {
  const [encerrando, setEncerrando] = useState(false);
  const ativo = ATIVOS.includes(lead.status);
  const acao = "inline-flex h-12 items-center justify-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition-colors disabled:opacity-60";
  return (
    <Ficha rotulo={`Ficha de ${lead.nome}`} foto={foto} titulo={lead.nome} detalhe={`${interesseDoLead(lead)}, desde ${dataCurta(lead.criadoEm)}`} selo={<Badge status={lead.status} />} onFechar={onFechar}>
      {vaiSairDaLista(lead) && (
        <p className="flex items-start gap-2.5 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-3 text-sm leading-snug">
          <Icon name="clock" className="mt-0.5 size-4 shrink-0 text-danger" />
          <span>
            <b className="font-semibold">O prazo {prazoFalado(lead.vaiAoPainelEm)}.</b>{" "}
            {new Date(lead.vaiAoPainelEm) < new Date() ? "Ele sai para o painel no próximo lote." : "Depois disso, ele vai para o painel."} {lead.precisaAvancar ? `Já foram 2 conversas sem avançar: para ficar com ele, o cliente precisa ${passosQueFaltam(lead.etapas)}.` : "Abrir o WhatsApp não basta: fale com o cliente e diga como foi."}
          </span>
        </p>
      )}
      {lead.atendidoAntes && <p className="text-sm font-medium text-gold">Já foi atendido antes: veja o histórico.</p>}

      {ativo && lead.precisaAvancar && !vaiSairDaLista(lead) && <p className="text-sm text-ink-2">2 conversas sem avançar. As 72 horas só recomeçam se o cliente {passosQueFaltam(lead.etapas)}.</p>}
      {ativo && lead.tentativas > 0 && <p className="text-sm text-ink-2">{lead.tentativas === 1 ? "1 tentativa" : `${lead.tentativas} tentativas seguidas`} sem resposta. O prazo continua correndo.</p>}

      {ativo ? (
        <AtendimentoLead lead={lead} retorno={retorno} onIniciarAtendimento={(l) => onStatus(l.id, "em_atendimento")} onRetorno={onRetorno} />
      ) : (
        lead.telefone && <p className="select-all text-lg font-semibold tabular-nums">{formatarTelefone(lead.telefone)}</p>
      )}
      {lead.mensagem && <MensagemLead texto={lead.mensagem} />}

      {ativo && (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => contarConversa(lead)} className={`${acao} border-line text-ink-2 hover:border-gold hover:text-ink`}>
            <Icon name="refresh" className="size-4.5" /> Atualizar
          </button>
          <button type="button" onClick={() => onAgendar(lead)} disabled={agendando} className={`${acao} border-gold/40 text-gold hover:bg-gold/10`}>
            <Icon name="calendar" className="size-4.5" /> {agendando ? "Abrindo agenda..." : "Agendar visita"}
          </button>
          {SIMULADOR_LIBERADO && (
            <Link to={`/corretor/simulador${lead.empreendimento?.id ? `?empreendimento=${lead.empreendimento.id}` : ""}`} className={`${acao} col-span-2 border-line text-ink-2 hover:border-gold hover:text-ink`}>
              <Icon name="calculator" className="size-4.5" /> Simular
            </Link>
          )}
        </div>
      )}
      {lead.email && <p className="flex items-center gap-2 text-sm text-ink-2"><Icon name="mail" className="size-4 shrink-0 text-gold" /> <span className="truncate">{lead.email}</span></p>}
      {ativo && (encerrando ? (
        <section aria-label="Encerrar lead" className="animate-fade-in space-y-3 rounded-2xl border border-line p-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-semibold">Por que encerrar?</h3>
            <button type="button" onClick={() => setEncerrando(false)} className="min-h-11 text-sm text-ink-2 hover:text-ink">Voltar</button>
          </div>
          <EncerrarLead leadId={lead.id} onFeito={onEncerrado} />
        </section>
      ) : (
        <button type="button" onClick={() => setEncerrando(true)} className={`${acao} w-full border-line text-ink-2 hover:border-gold hover:text-ink`}>Encerrar lead</button>
      ))}
      <ParteDaFicha titulo="Histórico"><LeadAtividades leadId={lead.id} /></ParteDaFicha>
    </Ficha>
  );
}

// Lista ou quadro: a escolha fica guardada neste navegador.
const CHAVE_QUADRO = "placebrokers_leads_quadro";
const lerQuadro = () => { try { return localStorage.getItem(CHAVE_QUADRO) === "1"; } catch { return false; } };

export default function MeusLeadsPage({ abrirCadastro = false }) {
  usePageTitle("Meus leads");
  const [params] = useSearchParams();
  const [aba, setAba] = useState(params.get("cliente") ? "clientes" : "abertos");
  // Cliente escolhido na busca do topo: abre a carteira, com ele em primeiro.
  const clienteBuscado = params.get("cliente");
  useEffect(() => { if (clienteBuscado) setAba("clientes"); }, [clienteBuscado]);
  const [quadro, setQuadro] = useState(lerQuadro);
  const agora = useAgora();
  const fotoDe = useFotos();
  const [leads, setLeads] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [vendas, setVendas] = useState([]);
  const [perdidas, setPerdidas] = useState([]);
  const [retornos, setRetornos] = useState({});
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
  const ficha = useFichaNoEndereco(leads);
  const [aviso, setAviso] = useState("");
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
    // Assim que ele diz como foi, o prazo novo aparece no cartão.
    window.addEventListener(CONTATO_RESPONDIDO, atualizar);
    return () => {
      clearInterval(t);
      window.removeEventListener(CONTATO_RESPONDIDO, atualizar);
      document.removeEventListener("visibilitychange", atualizar);
    };
  }, []);

  const mudarStatus = useCallback(async (id, status) => {
    setErro("");
    try {
      const atualizado = await atualizarStatusLead(id, status);
      setLeads((lista) => lista.map((l) => (l.id === id ? atualizado : l)));
    } catch (e) {
      setErro(e.message);
    }
  }, []);

  // Conversa contada pelo botão Atualizar ou pelo quadro: quem ainda era novo passa para em atendimento.
  useEffect(() => {
    const contou = async ({ detail }) => {
      if (!detail?.conversou || !leads.some((l) => l.id === detail.id && l.status === "novo")) return;
      await mudarStatus(detail.id, "em_atendimento");
      listarMeusLeads().then(setLeads).catch(() => {});
    };
    window.addEventListener(CONTATO_RESPONDIDO, contou);
    return () => window.removeEventListener(CONTATO_RESPONDIDO, contou);
  }, [leads, mudarStatus]);

  // Lead aceito volta com o contato; lead que venceu e foi para outro corretor sai da lista.
  const abrirFicha = ficha.abrir;
  const aceitou = useCallback((lead) => {
    setLeads((lista) => lista.map((l) => (l.id === lead.id ? lead : l)));
    abrirFicha(lead);
  }, [abrirFicha]);
  const perdeu = useCallback((lead, mensagem) => {
    setLeads((lista) => lista.filter((l) => l.id !== lead.id));
    setErro(mensagem);
  }, []);

  // Encerrado some para o corretor, com o cliente que veio dele. O histórico fica com o gerente.
  const fecharFicha = ficha.fechar;
  const encerrou = useCallback((lead) => {
    fecharFicha();
    setLeads((lista) => lista.filter((l) => l.id !== lead.id));
    setClientes((lista) => lista.filter((c) => c.leadOrigem?.id !== lead.id));
    setAviso(`Lead de ${lead.nome} encerrado. O seu gerente foi avisado.`);
  }, [fecharFicha]);

  const vendasPorCliente = useMemo(() => {
    const mapa = new Map();
    for (const v of vendas) if (v.cliente_id) mapa.set(v.cliente_id, [...(mapa.get(v.cliente_id) ?? []), v]);
    return mapa;
  }, [vendas]);

  const abertos = leads.filter((l) => ATIVOS.includes(l.status));
  const paraAceitar = abertos.filter(esperandoAceite);
  const abas = [
    ["abertos", "Em aberto", abertos.length],
    ["clientes", "Carteira", clientes.length],
    ["convertido", "Convertidos", leads.filter((l) => l.status === "convertido").length],
    ...(perdidas.length ? [["perdidas", "Vendidos por outro", perdidas.length]] : []),
  ];
  // Em aberto vem na ordem do que fazer; os convertidos, do jeito que a API manda (mais recentes primeiro).
  const grupos = aba === "abertos"
    ? filaDeLeads(abertos.filter((l) => !esperandoAceite(l)), retornos, agora)
    : [{ id: aba, itens: leads.filter((l) => l.status === aba).map((lead) => ({ lead, situacao: { texto: `Chegou em ${dataCurta(lead.criadoEm)}` } })) }];
  const temLeads = grupos.some((g) => g.itens.length);
  const noQuadro = quadro && aba === "abertos" && !carregando && temLeads;
  const trocarVista = (valor) => {
    setQuadro(valor);
    try { localStorage.setItem(CHAVE_QUADRO, valor ? "1" : "0"); } catch { /* sem armazenamento: vale só até sair da tela */ }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="pb-page-title">Meus leads</h1>
        <button type="button" onClick={() => setModal(true)} className="inline-flex h-11 items-center gap-2 rounded-xl bg-gold-gradient px-5 text-sm font-semibold text-[#1a1408] transition hover:brightness-110">
          <Icon name="userPlus" className="size-4.5" /> Cadastrar cliente
        </button>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1"><Abas itens={abas} ativa={aba} onEscolher={setAba} rotulo="Meus leads" /></div>
        {aba === "abertos" && (
          <div role="group" aria-label="Como ver os leads" className="hidden shrink-0 rounded-xl border border-line bg-card-2 p-0.5 xl:flex">
            {[[false, "list", "Lista"], [true, "columns", "Quadro"]].map(([valor, icone, rotulo]) => (
              <button key={rotulo} type="button" aria-pressed={quadro === valor} onClick={() => trocarVista(valor)}
                className={`inline-flex h-10 items-center gap-2 rounded-[0.65rem] px-3.5 text-sm transition-colors ${quadro === valor ? "bg-gold/15 font-semibold text-gold" : "text-ink-2 hover:text-ink"}`}>
                <Icon name={icone} className="size-4" /> {rotulo}
              </button>
            ))}
          </div>
        )}
      </div>

      {erro && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">{erro}</p>}
      {aviso && <p role="status" className="animate-fade-in rounded-xl border border-ok/40 bg-ok/10 px-4 py-3 text-sm">{aviso}</p>}
      {carregando && (
        <div className="grid gap-3 lg:grid-cols-2" aria-busy="true" aria-label="Carregando">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-40 animate-pulse rounded-2xl bg-card" />)}
        </div>
      )}

      {!carregando && paraAceitar.map((l) => (
        <section key={l.id} aria-label="Novo lead da roleta" className="animate-fade-up grid gap-4 rounded-2xl border border-gold/60 bg-gold/10 p-4 sm:grid-cols-[minmax(0,1fr)_22rem] sm:items-center sm:p-5">
          <div className="flex min-w-0 items-center gap-4">
            <FotoImovel src={fotoDe(l.empreendimento)} className="size-20" />
            <div className="min-w-0">
              <h2 className="text-lg font-bold tracking-tight">Novo lead da roleta</h2>
              <p className="truncate text-sm text-ink-2">{interesseDoLead(l)}</p>
              {l.atendidoAntes && <p className="mt-0.5 text-sm font-medium text-gold">Já foi atendido antes</p>}
            </div>
          </div>
          <AceiteLead lead={l} onAceito={aceitou} onPerdido={perdeu} />
        </section>
      ))}

      {noQuadro && (
        <div className="hidden xl:block">
          <QuadroLeads colunas={quadroDeLeads(grupos.flatMap((g) => g.itens))} onAbrir={ficha.abrir} onAtualizar={(l) => contarConversa(l)}
            onMover={(l, coluna) => (coluna === "visita" ? agendarVisita(l) : contarConversa(l, coluna))} onIniciarAtendimento={(l) => mudarStatus(l.id, "em_atendimento")} />
        </div>
      )}
      {!carregando && aba in VAZIO && (temLeads ? grupos.map((g) => (
        <section key={g.id} aria-label={g.titulo} className={`space-y-3 ${noQuadro ? "xl:hidden" : ""}`}>
          {g.titulo && <h2 className="text-base font-bold tracking-tight">{g.titulo} <span className="font-semibold text-ink-3">{g.itens.length}</span></h2>}
          <ul className="grid gap-3 lg:grid-cols-2">
            {g.itens.map(({ lead, situacao }) => (
              <LeadNaLista key={lead.id} lead={lead} situacao={situacao} grupo={g.id} foto={fotoDe(lead.empreendimento)}
                onAbrir={() => ficha.abrir(lead)} onIniciarAtendimento={(l) => mudarStatus(l.id, "em_atendimento")} />
            ))}
          </ul>
        </section>
      )) : paraAceitar.length === 0 && <p className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-ink-2">{leads.length === 0 ? VAZIO.inicio : VAZIO[aba]}</p>)}

      {ficha.aberto && !esperandoAceite(ficha.aberto) && (
        <FichaDoLead
          lead={ficha.aberto}
          foto={fotoDe(ficha.aberto.empreendimento)}
          retorno={retornos[ficha.aberto.id]}
          agendando={agendando === ficha.aberto.id}
          onFechar={ficha.fechar}
          onAgendar={agendarVisita}
          onStatus={mudarStatus}
          onEncerrado={encerrou}
          onRetorno={(lead, r) => setRetornos((m) => ({ ...m, [lead.id]: r }))}
        />
      )}

      {!carregando && aba === "clientes" && (
        clientes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-ink-2">
            Sua carteira está vazia.
            <button type="button" onClick={() => setModal(true)} className="ml-1 inline-flex min-h-11 items-center text-gold hover:underline">Cadastrar o primeiro cliente</button>
          </div>
        ) : (
          <ul className="grid gap-3 lg:grid-cols-2">
            {[...clientes].sort((a, b) => Number(String(b.id) === clienteBuscado) - Number(String(a.id) === clienteBuscado)).map((c) => (
              <li key={c.id} className={`space-y-3 rounded-2xl border bg-card p-4 ${String(c.id) === clienteBuscado ? "border-gold" : "border-line"}`}>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="truncate font-semibold">{c.nome}</h3>
                  {c.aguardaAprovacao
                    ? <span className="shrink-0 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-300">Aguardando o gerente</span>
                    : <span className="shrink-0 text-xs text-ink-3">desde {dataCurta(c.criadoEm)}</span>}
                </div>
                <p className="text-sm text-ink-2">{mascarar(c.telefone ?? "")}{c.email ? ` · ${c.email}` : ""}</p>
                {c.observacoes && <p className="rounded-xl bg-card-2 px-3 py-2 text-sm text-ink-2">{c.observacoes}</p>}
                <VendasDoCliente vendas={vendasPorCliente.get(c.id)} />
                <div className="flex flex-wrap gap-2">
                  {c.telefone && <BotaoZap telefone={c.telefone} />}
                  {SIMULADOR_LIBERADO && (
                    <Link to="/corretor/simulador" className="inline-flex h-11 items-center rounded-xl border border-line px-4 text-sm text-ink-2 transition-colors hover:border-gold hover:text-ink">
                      Simular
                    </Link>
                  )}
                  {!c.aguardaAprovacao && (
                    <Link to={`/corretor/vendas?cliente=${c.id}`} className="inline-flex h-11 items-center rounded-xl border border-line px-4 text-sm text-ink-2 transition-colors hover:border-gold hover:text-ink">
                      Lançar venda
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )
      )}

      {!carregando && aba === "perdidas" && (
        <ul className="grid gap-3 lg:grid-cols-2">
          {perdidas.map((p) => (
            <li key={p.id} className="space-y-1.5 rounded-2xl border border-line bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <h3 className="truncate font-semibold">{p.cliente ?? "Cliente"}</h3>
                <span className="shrink-0 text-xs text-ink-3">{dataCurta(/^\d{4}-\d{2}-\d{2}$/.test(p.dataVenda) ? `${p.dataVenda}T12:00:00` : p.dataVenda)}</span>
              </div>
              {p.empreendimento && <p className="truncate text-sm text-ink-2">{p.empreendimento}</p>}
              <p className="text-sm text-ink-2">Vendido por <b className="font-medium text-ink">{p.vendidoPor}</b>{p.gerente ? `, gerente ${p.gerente}` : ""}</p>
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
