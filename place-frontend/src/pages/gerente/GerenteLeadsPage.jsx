import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getAtividadesLead, marcarSaidaLead, reatribuirLead } from "@/services/gerente";
import { LeadAtividadesToggle } from "@/components/leads/LeadAtividades";
import { Selo, Vazio } from "@/components/admin/equipe/ui";
import { BotoesDeContato } from "@/components/leads/CartaoLead";
import { Abas } from "@/components/ui/Abas";
import { BarraDeFiltros, FILTRO } from "@/components/ui/BarraDeFiltros";
import { Ficha, ParteDaFicha } from "@/components/ui/Ficha";
import { FotoImovel } from "@/components/ui/FotoImovel";
import { Icon } from "@/components/ui/Icon";
import { useFichaNoEndereco } from "@/hooks/useFichaNoEndereco";
import { useFotos } from "@/hooks/useFotos";
import { formatarTelefone, linkLigar, linkWhatsApp } from "@/lib/atendimento";
import { rotuladorDePessoas } from "@/lib/pessoas";
import { passosQueFaltam } from "@/lib/etapasLead";
import { quandoFalado, vaiSairDaLista } from "@/lib/filaLeads";
import { interesseDoLead } from "@/lib/precoCatalogo";
import { EXPLICACAO_SAIDA, MOTIVOS_SAIDA } from "@/lib/saidaLead";
import { usePageTitle } from "@/hooks/usePageTitle";
import { MensagemLead } from "@/components/leads/MensagemLead";
import { useDadosEquipe } from "./useDadosEquipe";

const STATUS = {
  novo: ["ouro", "Novo"],
  em_atendimento: ["azul", "Em atendimento"],
  convertido: ["ok", "Convertido"],
  perdido: ["neutro", "Perdido"],
};
const STATUS_ABERTOS = ["novo", "em_atendimento"];
// Ano só quando não é o atual ("09 de out." / "15 de dez. de 2025").
const dataCurta = (iso) => {
  const d = new Date(iso);
  const outroAno = d.getFullYear() !== new Date().getFullYear();
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", ...(outroAno ? { year: "numeric" } : {}) });
};

function Reatribuir({ lead, membros, onFeito, onErro, reatribuir = reatribuirLead }) {
  const [destino, setDestino] = useState("");
  const [salvando, setSalvando] = useState(false);
  // Lead encerrado: escolher o corretor reabre, e pode ser o mesmo.
  const reabrir = lead.status === "perdido";
  const opcoes = membros.filter((m) => m.ativo && (reabrir || m.id !== lead.corretor?.id));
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
    <div className="animate-fade-in space-y-2 rounded-xl border border-gold/30 p-3">
      <p className="text-sm text-ink-2">{reabrir ? "Reabrir este lead com" : "Passar este lead para"} <strong className="text-ink">{nomeDestino}</strong>?</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setDestino("")} className="h-11 rounded-xl border border-line text-sm text-ink-2">Voltar</button>
        <button type="button" disabled={salvando} onClick={confirmar} className="h-11 rounded-xl bg-gold-gradient text-sm font-semibold text-[#1a1408] disabled:opacity-60">{salvando ? "Passando..." : "Confirmar"}</button>
      </div>
    </div>
  ) : (
    <select value="" onChange={(e) => setDestino(e.target.value)} aria-label={`Reatribuir ${lead.nome}`} className="h-11 w-full rounded-xl border border-line bg-card-2 px-3 text-sm text-ink-2 outline-none focus:border-gold">
      <option value="">{lead.comGerente ? "Escolher o corretor…" : reabrir ? "Reabrir o lead com…" : "Passar para outro corretor…"}</option>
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
    <div className="animate-fade-in space-y-2 rounded-xl border border-gold/30 p-3">
      <p className="text-sm text-ink-2">
        Encerrar o lead de {lead.nome}: <strong className="text-ink">{MOTIVOS_SAIDA[motivo].toLowerCase()}</strong>? O lead sai da roleta e do painel{motivo === "numero_errado" ? ", e o telefone é retirado do cadastro" : motivo === "nao_quer_contato" ? ", e o telefone não aparece mais" : ""}.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setMotivo("")} className="h-11 rounded-xl border border-line text-sm text-ink-2">Voltar</button>
        <button type="button" disabled={salvando} onClick={confirmar} className="h-11 rounded-xl bg-gold-gradient text-sm font-semibold text-[#1a1408] disabled:opacity-60">{salvando ? "Encerrando..." : "Encerrar lead"}</button>
      </div>
    </div>
  ) : (
    <select value="" onChange={(e) => setMotivo(e.target.value)} aria-label={`Saída de ${lead.nome}`} className="h-11 w-full rounded-xl border border-line bg-card-2 px-3 text-sm text-ink-2 outline-none focus:border-gold">
      <option value="">Encerrar lead…</option>
      {Object.entries(MOTIVOS_SAIDA).map(([k, r]) => <option key={k} value={k}>{r}{EXPLICACAO_SAIDA[k] && ` (${EXPLICACAO_SAIDA[k].toLowerCase()})`}</option>)}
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
      descricao={(n) => `${n} ${n === 1 ? "lead" : "leads"} com os seus corretores. Você pode passar um lead de um corretor para outro da equipe. Os que chegam do site são distribuídos pela roleta.`}
    />
  );
}

/** Uma linha da lista: o essencial para achar o lead e falar com o cliente. O resto fica na ficha. */
function LinhaLead({ lead, foto, onAbrir, children }) {
  const [tom, rotulo] = STATUS[lead.status] ?? STATUS.novo;
  return (
    <li className="group relative px-3.5 py-3 transition-colors hover:bg-white/[0.03] sm:px-4">
      <div className="flex items-center gap-3.5">
        <FotoImovel src={foto} className="size-14" />
        <div className="grid min-w-0 flex-1 gap-x-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_9rem] lg:items-center">
          <div className="min-w-0">
            <h3 className="text-[0.9375rem] font-bold leading-snug">
              <button type="button" onClick={onAbrir} className="block w-full truncate text-left after:absolute after:inset-0 group-hover:text-gold">{lead.nome}</button>
            </h3>
            <p className="truncate text-sm text-ink-2">{interesseDoLead(lead)}</p>
            {lead.encerradoPeloCorretor
              ? <p className="text-sm font-semibold leading-snug text-gold">Encerrado pelo corretor: {MOTIVOS_SAIDA[lead.saidaMotivo].toLowerCase()}</p>
              : vaiSairDaLista(lead) && <p className="text-sm font-semibold leading-snug text-[#ff8a80]">Prazo acaba {quandoFalado(lead.vaiAoPainelEm)}{lead.precisaAvancar && ", sem avanço"}</p>}
          </div>
          <p className="truncate text-sm text-ink-2">
            {lead.comGerente
              ? <span className="font-semibold text-gold">Com você para distribuir</span>
              : <>Com {lead.corretor?.nome ?? "ninguém"}<span className="lg:hidden">, {rotulo.toLowerCase()}</span></>}
          </p>
          <p className="hidden items-center lg:flex"><Selo tom={tom}>{rotulo}</Selo></p>
        </div>
        <span className="hidden w-20 shrink-0 text-right text-sm text-ink-2 sm:block">{dataCurta(lead.criadoEm)}</span>
        {lead.telefone && (
          <div className="relative z-[1] flex shrink-0 gap-2">
            <a href={linkLigar(lead.telefone)} aria-label={`Ligar para ${lead.nome}`} className="hidden size-11 place-items-center rounded-xl border border-line bg-white/[0.04] transition-colors hover:border-gold sm:grid"><Icon name="phone" className="size-4.5" /></a>
            <a href={linkWhatsApp(lead.telefone)} target="_blank" rel="noreferrer" aria-label={`WhatsApp de ${lead.nome}`} className="grid size-11 place-items-center rounded-xl bg-[#25D366] text-[#06210f] transition hover:brightness-110"><Icon name="messageCircle" className="size-5" /></a>
          </div>
        )}
      </div>
      {children && <div className="relative z-[1] mt-3 sm:ml-[4.375rem] sm:max-w-sm">{children}</div>}
    </li>
  );
}

const POR_PAGINA = 20;

/** Lista de leads de um time (equipe do gerente ou diretoria do diretor), com contato e repasse. */
export function LeadsDoTime({ membros, leads, carregando, erro, atualizarLead, titulo, descricao, reatribuir, escopo = "equipe", historico, marcarSaida }) {
  const [aviso, setAviso] = useState("");
  const [falha, setFalha] = useState("");
  const [busca, setBusca] = useState("");
  const [corretorId, setCorretorId] = useState("");
  const [params] = useSearchParams();
  const [status, setStatus] = useState(params.get("status") ?? "");
  const [limite, setLimite] = useState(POR_PAGINA);
  useEffect(() => setLimite(POR_PAGINA), [busca, corretorId, status]);
  const fotoDe = useFotos();
  const ficha = useFichaNoEndereco(leads);

  const semStatus = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return leads
      .filter((l) => (!corretorId || l.corretor?.id === corretorId) && (!q || `${l.nome} ${l.email ?? ""} ${l.telefone ?? ""} ${l.empreendimento?.nome ?? ""}`.toLowerCase().includes(q)))
      // Primeiro o que ficou com o gerente ou com o diretor para distribuir, depois o que vai para o painel.
      .sort((a, b) => Number(Boolean(b.comGerente)) - Number(Boolean(a.comGerente)) || Number(vaiSairDaLista(b)) - Number(vaiSairDaLista(a)) || new Date(b.criadoEm) - new Date(a.criadoEm));
  }, [leads, busca, corretorId]);
  const visiveis = semStatus.filter((l) => !status || l.status === status);
  const comVoce = leads.filter((l) => l.comGerente).length;
  const semParaQuemPassar = membros.filter((m) => m.ativo).length < 2;
  const aberto = ficha.aberto;

  // Lead encerrado: só o gerente reabre (o diretor usa esta mesma tela, sem encerrar nem reabrir).
  const repasse = (l) => (l.status !== "perdido" || marcarSaida) && (
    <Reatribuir lead={l} membros={membros} reatribuir={reatribuir} onErro={(m) => { setAviso(""); setFalha(m); }}
      onFeito={(novo, nome) => { setFalha(""); atualizarLead(novo); setAviso(l.status === "perdido" ? `Lead de ${novo.nome} reaberto com ${nome}.` : `Lead de ${novo.nome} passou para ${nome}.`); ficha.fechar(); }} />
  );
  const mensagens = (
    <>
      {(erro || falha) && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">{erro || falha}</p>}
      {aviso && <p role="status" className="animate-fade-in rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">{aviso}</p>}
    </>
  );

  return (
    <div className="space-y-5">
      <div className="animate-fade-up">
        <h1 className="pb-page-title">{titulo}</h1>
        <p className="mt-1 max-w-[80ch] text-sm text-ink-2">{descricao(leads.length)}</p>
      </div>
      {!aberto && mensagens}
      {comVoce > 0 && (
        <p role="status" className="rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
          {comVoce === 1 ? "1 lead está" : `${comVoce} leads estão`} com você para distribuir: {escopo === "diretoria" ? "nenhum corretor da diretoria com foco no empreendimento estava na roleta" : "o corretor foi desativado e ninguém da equipe tem foco no empreendimento"}.
        </p>
      )}
      {!carregando && leads.length > 0 && semParaQuemPassar && (
        <p className="rounded-xl border border-line bg-card px-4 py-3 text-sm text-ink-2">Para repassar leads, a {escopo} precisa de mais de um corretor ativo.</p>
      )}

      <div className="space-y-3">
        <BarraDeFiltros busca={busca} onBusca={setBusca} placeholder="Nome, contato ou imóvel" ativos={corretorId ? 1 : 0}>
          <select value={corretorId} onChange={(e) => setCorretorId(e.target.value)} aria-label="Corretor" className={FILTRO}>
            <option value="">Todos os corretores</option>
            {membros.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
          </select>
        </BarraDeFiltros>
        <Abas rotulo="Status" ativa={status} onEscolher={setStatus}
          itens={[["", "Todos", semStatus.length], ...Object.entries(STATUS).map(([k, [, r]]) => [k, r, semStatus.filter((l) => l.status === k).length])]} />
      </div>

      {carregando ? (
        <div className="space-y-2" aria-busy="true">{[0, 1, 2, 3].map((i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-card" />)}</div>
      ) : visiveis.length === 0 ? (
        <Vazio>{leads.length === 0 ? "Nenhum lead com os seus corretores ainda." : "Nenhum lead com esses filtros."}</Vazio>
      ) : (
        <ul className="animate-fade-up divide-y divide-line-soft overflow-hidden rounded-2xl border border-line bg-card">
          {visiveis.slice(0, limite).map((l) => (
            <LinhaLead key={l.id} lead={l} foto={fotoDe(l.empreendimento)} onAbrir={() => { setAviso(""); setFalha(""); ficha.abrir(l); }}>
              {/* Distribuir é a tarefa do dia: fica na lista, sem abrir a ficha. */}
              {l.comGerente && repasse(l)}
            </LinhaLead>
          ))}
        </ul>
      )}
      {visiveis.length > limite && (
        <button type="button" onClick={() => setLimite((n) => n + POR_PAGINA)} className="mx-auto flex h-11 items-center gap-2 rounded-xl border border-line px-5 text-sm text-ink-2 transition-colors hover:border-gold hover:text-ink">
          Mostrar mais <span className="text-ink-3">({limite} de {visiveis.length})</span>
        </button>
      )}

      {aberto && (
        <Ficha rotulo={`Ficha de ${aberto.nome}`} foto={fotoDe(aberto.empreendimento)} titulo={aberto.nome} detalhe={`${interesseDoLead(aberto)}, desde ${dataCurta(aberto.criadoEm)}`}
          selo={<Selo tom={(STATUS[aberto.status] ?? STATUS.novo)[0]}>{(STATUS[aberto.status] ?? STATUS.novo)[1]}</Selo>} onFechar={ficha.fechar}>
          {mensagens}
          {aberto.atendidoAntes && <p className="text-sm font-medium text-gold">Já foi atendido antes</p>}
          {aberto.telefone ? (
            <div className="space-y-3">
              <p className="select-all text-lg font-semibold tabular-nums">{formatarTelefone(aberto.telefone)}</p>
              <BotoesDeContato nome={aberto.nome} telefone={aberto.telefone} />
            </div>
          ) : <p className="text-sm text-ink-2">{aberto.saidaMotivo === "nao_quer_contato" ? "Pediu para não ser mais procurado. O contato fica guardado, sem aparecer aqui." : "Sem telefone"}</p>}
          {aberto.email && <p className="flex items-center gap-2 text-sm text-ink-2"><Icon name="mail" className="size-4 shrink-0 text-gold" /> <span className="truncate">{aberto.email}</span></p>}
          {aberto.mensagem && <MensagemLead texto={aberto.mensagem} />}
          <ParteDaFicha titulo="Atendimento">
            <div className="space-y-3">
              <p className="text-sm text-ink-2">{aberto.comGerente ? "Com você para distribuir." : <>Com o corretor <b className="font-semibold text-ink">{aberto.corretor?.nome ?? "nenhum"}</b>.</>}</p>
              {aberto.tentativas > 0 && <p className="text-sm text-ink-2">{aberto.tentativas === 1 ? "1 tentativa" : `${aberto.tentativas} tentativas seguidas`} sem conseguir falar com o cliente.</p>}
              {STATUS_ABERTOS.includes(aberto.status) && aberto.precisaAvancar && <p className="text-sm text-ink-2">2 conversas sem avançar de etapa. O prazo só recomeça se o cliente {passosQueFaltam(aberto.etapas)}.</p>}
              {aberto.saidaMotivo && <p className="text-sm text-ink-2">{aberto.encerradoPeloCorretor ? "Encerrado pelo corretor" : "Saída"}: <span className="text-ink">{MOTIVOS_SAIDA[aberto.saidaMotivo]}</span>{aberto.encerradoPeloCorretor && marcarSaida && ". Se não foi isso, reabra com ele ou com outro corretor."}{!marcarSaida && ". Só o gerente da equipe reabre."}</p>}
              {repasse(aberto)}
              {marcarSaida && <MarcarSaida lead={aberto} marcar={marcarSaida} onErro={(m) => { setAviso(""); setFalha(m); }} onFeito={(novo) => { setFalha(""); atualizarLead(novo); setAviso(`Lead de ${novo.nome} encerrado: ${MOTIVOS_SAIDA[novo.saidaMotivo].toLowerCase()}.`); }} />}
            </div>
          </ParteDaFicha>
          {historico && <LeadAtividadesToggle leadId={aberto.id} listar={historico} somenteLeitura />}
        </Ficha>
      )}
    </div>
  );
}
