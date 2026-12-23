import { useMemo, useState } from "react";
import { getAtividadesLead, marcarSaidaLead, reatribuirLead } from "@/services/gerente";
import { LeadAtividadesToggle } from "@/components/leads/LeadAtividades";
import { CAMPO, Vazio } from "@/components/admin/equipe/ui";
import { Icon } from "@/components/ui/Icon";
import { formatarTelefone, linkLigar, linkWhatsApp } from "@/lib/atendimento";
import { rotuladorDePessoas } from "@/lib/pessoas";
import { interesseDoLead } from "@/lib/precoCatalogo";
import { MOTIVOS_SAIDA } from "@/lib/saidaLead";
import { usePageTitle } from "@/hooks/usePageTitle";
import { MensagemLead } from "@/components/leads/MensagemLead";
import { ListaDeLeads } from "@/components/corretor/ListaDeLeads";
import { TopoDaFicha } from "@/components/corretor/TopoDaFicha";
import { useFichaAberta } from "@/hooks/useFichaAberta";
import { useFotos } from "@/hooks/useFotos";
import { quandoFalado } from "@/lib/filaLeads";
import { useDadosEquipe } from "./useDadosEquipe";

const STATUS = { novo: "Novo", em_atendimento: "Em atendimento", convertido: "Virou cliente", perdido: "Perdido" };

/** Primeiro o que o gerente ou o diretor precisa distribuir, depois os novos, os em atendimento e os encerrados. */
const GRUPOS = [
  ["distribuir", "Para você distribuir", (l) => l.comGerente],
  ["novos", "Novos", (l) => l.status === "novo"],
  ["atendimento", "Em atendimento", (l) => l.status === "em_atendimento"],
  ["encerrados", "Encerrados", () => true],
];
const situacaoDoTime = (l) => (l.comGerente ? { texto: "Com você para distribuir", urgente: true } : { texto: `Com ${l.corretor?.nome ?? "nenhum corretor"}`, urgente: false });
function agrupar(leads) {
  const grupos = GRUPOS.map(([id, titulo]) => ({ id, titulo, itens: [] }));
  for (const lead of leads) grupos[GRUPOS.findIndex(([, , cabe]) => cabe(lead))].itens.push({ lead, situacao: situacaoDoTime(lead) });
  return grupos.filter((g) => g.itens.length);
}

function Reatribuir({ lead, membros, onFeito, onErro, reatribuir = reatribuirLead }) {
  const [destino, setDestino] = useState("");
  const [salvando, setSalvando] = useState(false);
  const opcoes = membros.filter((m) => m.ativo && m.id !== lead.corretor?.id);
  const nomeDestino = membros.find((m) => m.id === destino)?.nome;

  async function confirmar() {
    setSalvando(true);
    try {
      onFeito(await reatribuir(lead.id, destino), nomeDestino);
      setDestino("");
    } catch (e) {
      onErro(e.message);
    } finally {
      setSalvando(false);
    }
  }

  // Sem outro corretor ativo não há para quem passar: o aviso aparece uma vez só, no topo da lista.
  // Lead convertido já é cliente do corretor que atendeu: passar só o lead separaria cliente e vendas dele.
  if (opcoes.length === 0 || lead.status === "convertido") return null;
  const rotulo = rotuladorDePessoas(opcoes);
  return destino ? (
    <div className="animate-fade-in space-y-3 rounded-2xl border border-gold/30 p-4">
      <p className="text-[15px] text-ink-2">Passar este lead para <strong className="text-ink">{nomeDestino}</strong>?</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setDestino("")} className="h-11 rounded-xl border border-line text-sm text-ink-2">Voltar</button>
        <button type="button" disabled={salvando} onClick={confirmar} className="h-11 rounded-xl bg-gold-gradient text-sm font-semibold text-[#1a1408] disabled:opacity-60">{salvando ? "Passando..." : "Confirmar"}</button>
      </div>
    </div>
  ) : (
    <select value="" onChange={(e) => setDestino(e.target.value)} aria-label={`Reatribuir ${lead.nome}`} className="h-13 w-full rounded-2xl border border-line bg-card-2 px-4 text-[15px] text-ink outline-none focus:border-gold scheme-dark">
      <option value="">{lead.comGerente ? "Escolher o corretor…" : "Passar para outro corretor…"}</option>
      {opcoes.map((m) => <option key={m.id} value={m.id}>{rotulo(m)}</option>)}
    </select>
  );
}

function MarcarSaida({ lead, marcar, onFeito, onErro }) {
  const [motivo, setMotivo] = useState("");
  const [salvando, setSalvando] = useState(false);

  async function confirmar() {
    setSalvando(true);
    try {
      onFeito(await marcar(lead.id, motivo));
    } catch (e) {
      onErro(e.message);
      setSalvando(false);
    }
  }

  if (lead.saidaMotivo || lead.status === "convertido") return null;
  return motivo ? (
    <div className="animate-fade-in space-y-3 rounded-2xl border border-gold/30 p-4">
      <p className="text-[15px] text-ink-2">
        Marcar a saída de {lead.nome}: <strong className="text-ink">{MOTIVOS_SAIDA[motivo].toLowerCase()}</strong>? O lead sai da roleta e do painel{motivo === "numero_errado" ? ", e o telefone é retirado do cadastro" : ""}.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setMotivo("")} className="h-11 rounded-xl border border-line text-sm text-ink-2">Voltar</button>
        <button type="button" disabled={salvando} onClick={confirmar} className="h-11 rounded-xl bg-gold-gradient text-sm font-semibold text-[#1a1408] disabled:opacity-60">{salvando ? "Marcando..." : "Marcar saída"}</button>
      </div>
    </div>
  ) : (
    <select value="" onChange={(e) => setMotivo(e.target.value)} aria-label={`Saída de ${lead.nome}`} className="h-13 w-full rounded-2xl border border-line bg-card-2 px-4 text-[15px] text-ink outline-none focus:border-gold scheme-dark">
      <option value="">Marcar saída do lead…</option>
      {Object.entries(MOTIVOS_SAIDA).map(([k, r]) => <option key={k} value={k}>{r}</option>)}
    </select>
  );
}

export default function GerenteLeadsPage() {
  usePageTitle("Leads da equipe");
  const dados = useDadosEquipe();
  return (
    <LeadsDoTime
      {...dados}
      titulo="Leads da equipe"
      historico={getAtividadesLead}
      marcarSaida={marcarSaidaLead}
      descricao={(n) => `${n} ${n === 1 ? "lead" : "leads"} com os seus corretores. Você pode passar um lead de um corretor para outro da equipe; os que chegam do site entram pela roleta.`}
    />
  );
}

/** Lista de leads de um time (equipe do gerente ou diretoria do diretor), com contato e repasse. */
export function LeadsDoTime({ membros, leads, carregando, erro, atualizarLead, titulo, descricao, reatribuir, escopo = "equipe", historico, marcarSaida }) {
  const [aviso, setAviso] = useState("");
  const [falha, setFalha] = useState("");
  const [busca, setBusca] = useState("");
  const [corretorId, setCorretorId] = useState("");
  const [status, setStatus] = useState("");

  const grupos = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return agrupar(leads
      .filter((l) => (!corretorId || l.corretor?.id === corretorId) && (!status || l.status === status) && (!q || `${l.nome} ${l.email ?? ""} ${l.telefone ?? ""} ${l.empreendimento?.nome ?? ""}`.toLowerCase().includes(q)))
      .sort((a, b) => new Date(b.criadoEm) - new Date(a.criadoEm)));
  }, [leads, busca, corretorId, status]);
  const fotoDe = useFotos();
  const { ativo, noCelular, abrir, fechar } = useFichaAberta(grupos.flatMap((g) => g.itens.map((i) => i.lead)));
  const falhou = (m) => { setAviso(""); setFalha(m); };
  const comVoce = leads.filter((l) => l.comGerente).length;
  const semParaQuemPassar = membros.filter((m) => m.ativo).length < 2;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div className={noCelular ? "max-lg:hidden" : ""}>
        <h1>{titulo}</h1>
        <p className="mt-1 max-w-2xl text-[15px] text-ink-2">{descricao(leads.length)}</p>
      </div>
      {(erro || falha) && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">{erro || falha}</p>}
      {aviso && <p role="status" className="animate-fade-in rounded-xl border border-ok/30 bg-ok/10 px-4 py-3 text-[15px] text-ok">{aviso}</p>}
      {comVoce > 0 && (
        <p role="status" className={`rounded-xl border border-gold/40 bg-gold/10 px-4 py-3 text-[15px] text-gold ${noCelular ? "max-lg:hidden" : ""}`}>
          {comVoce === 1 ? "1 lead está" : `${comVoce} leads estão`} com você para distribuir: {escopo === "diretoria" ? "nenhum corretor da diretoria com foco no empreendimento estava na roleta" : "o corretor foi desativado e ninguém da equipe tem foco no empreendimento"}.
        </p>
      )}
      {!carregando && leads.length > 0 && semParaQuemPassar && (
        <p className="rounded-xl border border-line bg-card px-4 py-3 text-[15px] text-ink-2">Para repassar leads, a {escopo} precisa de mais de um corretor ativo.</p>
      )}

      <div className={`grid gap-3 sm:grid-cols-[1fr_14rem_12rem] ${noCelular ? "max-lg:hidden" : ""}`}>
        <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome, contato ou empreendimento" aria-label="Buscar" className={`${CAMPO} border-line focus:border-gold`} />
        <select value={corretorId} onChange={(e) => setCorretorId(e.target.value)} aria-label="Corretor" className={`${CAMPO} border-line`}>
          <option value="">Todos os corretores</option>
          {membros.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status" className={`${CAMPO} border-line`}>
          <option value="">Todos os status</option>
          {Object.entries(STATUS).map(([k, r]) => <option key={k} value={k}>{r}</option>)}
        </select>
      </div>

      {carregando ? (
        <div className="grid gap-3 lg:grid-cols-2" aria-busy="true">{[0, 1, 2, 3].map((i) => <div key={i} className="h-32 animate-pulse rounded-2xl bg-card" />)}</div>
      ) : !ativo ? (
        <Vazio>{leads.length === 0 ? "Nenhum lead com os seus corretores ainda." : "Nenhum lead com esses filtros."}</Vazio>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,23rem)_minmax(0,1fr)]">
          <div className={noCelular ? "max-lg:hidden" : ""}>
            <ListaDeLeads grupos={grupos} fotoDe={fotoDe} ativoId={ativo.id} onAbrir={abrir} />
          </div>
          <article key={ativo.id} aria-label={`Ficha de ${ativo.nome}`} className={`overflow-hidden rounded-3xl bg-card lg:sticky lg:top-24 lg:self-start ${noCelular ? "" : "max-lg:hidden"}`}>
            <TopoDaFicha
              foto={fotoDe(ativo.empreendimento)}
              situacao={situacaoDoTime(ativo).texto}
              urgente={ativo.comGerente}
              nome={ativo.nome}
              detalhe={`${interesseDoLead(ativo)}, chegou ${quandoFalado(ativo.criadoEm)}`}
              onVoltar={fechar}
            />
            <div className="space-y-5 p-5 sm:p-7 sm:pt-5">
              <div className="space-y-1 text-[15px] text-ink-2">
                <p>Status: <b className="font-semibold text-ink">{STATUS[ativo.status] ?? STATUS.novo}</b></p>
                {ativo.saidaMotivo && <p>Saída: <b className="font-semibold text-ink">{MOTIVOS_SAIDA[ativo.saidaMotivo]}</b></p>}
                {ativo.atendidoAntes && <p className="text-gold">Já foi atendido antes</p>}
                {ativo.email && <p className="truncate">{ativo.email}</p>}
              </div>
              {ativo.telefone ? (
                <div className="flex flex-wrap items-center gap-3">
                  <span className="mr-auto select-all text-[1.375rem] max-sm:w-full font-bold tabular-nums tracking-tight">{formatarTelefone(ativo.telefone)}</span>
                  <a href={linkWhatsApp(ativo.telefone)} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl max-sm:flex-1 bg-[#25D366] px-5 text-[15px] font-bold text-[#06210f] transition hover:brightness-110">
                    <Icon name="messageCircle" className="size-5" /> WhatsApp
                  </a>
                  <a href={linkLigar(ativo.telefone)} className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl max-sm:flex-1 bg-white px-5 text-[15px] font-bold text-[#0b203b] transition hover:brightness-110">
                    <Icon name="phone" className="size-5" /> Ligar
                  </a>
                </div>
              ) : <p className="text-[15px] text-ink-2">Sem telefone</p>}
              {ativo.mensagem && <MensagemLead texto={ativo.mensagem} />}
              <Reatribuir lead={ativo} membros={membros} reatribuir={reatribuir} onErro={falhou} onFeito={(novo, nome) => { setFalha(""); atualizarLead(novo); setAviso(`Lead de ${novo.nome} passou para ${nome}.`); }} />
              {marcarSaida && <MarcarSaida lead={ativo} marcar={marcarSaida} onErro={falhou} onFeito={(novo) => { setFalha(""); atualizarLead(novo); setAviso(`Saída de ${novo.nome} marcada: ${MOTIVOS_SAIDA[novo.saidaMotivo].toLowerCase()}.`); }} />}
              {historico && <LeadAtividadesToggle leadId={ativo.id} listar={historico} somenteLeitura />}
            </div>
          </article>
        </div>
      )}
    </div>
  );
}