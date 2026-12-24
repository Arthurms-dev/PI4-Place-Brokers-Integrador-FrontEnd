import { useEffect, useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useAsyncData } from "@/hooks/useAsyncData";
import { FotoImovel } from "@/components/ui/FotoImovel";
import { Numeros } from "@/components/ui/Numeros";
import { useAgora } from "@/components/leads/AtendimentoLead";
import { AvisoNotificacoes } from "@/components/leads/AvisoNotificacoes";
import { listarEmpreendimentos, STATUS } from "@/services/empreendimentos";
import { listarAgendamentos } from "@/services/agenda";
import { compromissosDeHoje, localDoCompromisso } from "@/lib/agendaCalendario";
import { caminhoDaVenda } from "@/lib/etapasLead";
import { situacaoDoLead, vaiSairDaLista } from "@/lib/filaLeads";
import { leadsEsperando, resumirInicio, ultimosAcessos } from "@/lib/inicioCorretor";
import { atualizarStatusLead, listarMeusLeads } from "@/services/meusLeads";
import { listarVendas } from "@/services/vendas";
import { listarMeusAcessos } from "@/services/eventos";
import { listarRetornos, registrarAtividade } from "@/services/leadAtividades";
import { anotarContato, CONTATO_RESPONDIDO } from "@/lib/contatoPendente";
import { chegadaDoLead, linkLigar, linkWhatsApp, tempoDesde, urgencia } from "@/lib/atendimento";
import { minhaRoleta } from "@/services/roleta";
import { esperandoAceite } from "@/lib/aceite";
import { situacaoDoCorretor } from "@/lib/roleta";
import { brl } from "@/lib/format";

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const hojePorExtenso = () => new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
const saudacao = (agora) => (agora.getHours() < 12 ? "Bom dia" : agora.getHours() < 18 ? "Boa tarde" : "Boa noite");
const horario = (iso) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

const COR_ESPERA = { ok: "text-ok", atencao: "text-gold", atrasado: "text-[#ff8a80]" };
const MOSTRAR = 6;

/**
 * Tudo o que pede o corretor hoje, numa lista só e já na ordem: primeiro quem espera o primeiro
 * contato (quem retorna primeiro leva o cliente), depois quem está para sair da lista e, por fim, os
 * retornos e compromissos pelo horário.
 */
function ParaFazerAgora({ leads, retornos, compromissos, fotoDe, agora }) {
  const [atendidos, setAtendidos] = useState(() => new Set());
  const [tudo, setTudo] = useState(false);

  // Abrir a conversa não tira o lead da lista: ele sai quando o corretor diz como foi.
  useEffect(() => {
    const respondeu = (e) => setAtendidos((s) => new Set(s).add(e.detail.id));
    window.addEventListener(CONTATO_RESPONDIDO, respondeu);
    return () => window.removeEventListener(CONTATO_RESPONDIDO, respondeu);
  }, []);

  function contato(lead, tipo) {
    anotarContato(lead, tipo);
    registrarAtividade(lead.id, {
      tipo,
      descricao: tipo === "ligacao" ? "Ligou para o cliente pelo app." : "Abriu a conversa no WhatsApp pelo app.",
    }).catch(() => {});
    atualizarStatusLead(lead.id, "em_atendimento").catch(() => {});
  }

  const esperando = leadsEsperando(leads, atendidos).map((l) => ({
    id: `l${l.id}`, para: `/corretor/leads?lead=${encodeURIComponent(l.id)}`, foto: fotoDe(l.empreendimento),
    titulo: esperandoAceite(l) ? "Novo lead da roleta" : l.nome,
    detalhe: l.empreendimento?.nome ?? "Interesse geral",
    quando: `Esperando ${tempoDesde(chegadaDoLead(l), agora)}`, cor: COR_ESPERA[urgencia(chegadaDoLead(l), agora)],
    aceitar: esperandoAceite(l), nome: l.nome, telefone: l.telefone, onContato: (tipo) => contato(l, tipo),
  }));
  const fimDoDia = new Date(agora);
  fimDoDia.setHours(23, 59, 59, 999);
  const doDia = [
    ...retornos.filter((r) => new Date(r.proximoContatoEm) <= fimDoDia && !atendidos.has(r.leadId)).map((r) => ({
      id: `r${r.atividadeId}`, leadId: r.leadId, data: new Date(r.proximoContatoEm), para: `/corretor/leads?lead=${encodeURIComponent(r.leadId)}`, foto: fotoDe(r.empreendimento),
      titulo: `Retornar para ${r.nome}`, detalhe: [r.empreendimento?.nome, r.nota].filter(Boolean).join(". "),
      quando: r.atrasado ? `Atrasado, era ${horario(r.proximoContatoEm)}` : `Hoje, ${horario(r.proximoContatoEm)}`, cor: r.atrasado ? "text-[#ff8a80]" : "text-gold",
      nome: r.nome, telefone: r.telefone, onContato: (tipo) => contato(leads.find((l) => l.id === r.leadId) ?? { id: r.leadId, nome: r.nome }, tipo),
    })),
    ...compromissos.map((c) => ({
      id: `c${c.id}`, data: new Date(c.dataHora), para: "/corretor/agenda", foto: fotoDe(c.empreendimento),
      titulo: `${c.tipo === "visita_imovel" ? "Visita" : "Reunião"} com ${c.cliente?.nome ?? "cliente"}`, detalhe: localDoCompromisso(c),
      quando: `Hoje, ${horario(c.dataHora)}`, cor: "text-gold", nome: c.cliente?.nome, telefone: c.cliente?.telefone,
    })),
  ].sort((x, y) => x.data - y.data);
  // Sem conversa, o lead vai para o painel e outro corretor pode pegar. Quem já tem retorno hoje está em doDia.
  const saindo = leads
    .filter((l) => vaiSairDaLista(l) && !atendidos.has(l.id) && !doDia.some((d) => d.leadId === l.id))
    .sort((x, y) => new Date(x.vaiAoPainelEm) - new Date(y.vaiAoPainelEm))
    .map((l) => ({
      id: `s${l.id}`, para: `/corretor/leads?lead=${encodeURIComponent(l.id)}`, foto: fotoDe(l.empreendimento),
      titulo: l.nome, detalhe: l.empreendimento?.nome ?? "Interesse geral",
      quando: situacaoDoLead(l, null, agora).texto, cor: "text-[#ff8a80]",
      nome: l.nome, telefone: l.telefone, onContato: (tipo) => contato(l, tipo),
    }));
  const itens = [...esperando, ...saindo, ...doDia];

  return (
    <section aria-labelledby="para-fazer" className="rounded-2xl border border-line bg-card">
      <h2 id="para-fazer" className="flex items-center gap-2.5 px-4 pb-1 pt-4 text-lg font-bold tracking-tight sm:px-5">
        Para fazer agora
        {itens.length > 0 && <span className="min-w-6 rounded-full bg-gold px-2 text-center text-sm font-bold leading-6 text-[#1a1408]">{itens.length}</span>}
      </h2>
      {itens.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-4 px-4 pb-5 pt-2 sm:px-5">
          <p className="text-[0.9375rem] text-ink-2"><b className="font-semibold text-ok">Tudo em dia.</b> Ninguém esperando e nada marcado para hoje.</p>
          <Link to="/corretor/painel" className="inline-flex h-11 items-center gap-2 rounded-xl border border-gold/40 px-4 text-sm font-semibold text-gold hover:bg-gold/10">Ver leads para pegar</Link>
        </div>
      ) : (
        <ul className="divide-y divide-line-soft px-4 sm:px-5">
          {(tudo ? itens : itens.slice(0, MOSTRAR)).map((i, posicao) => {
            // O primeiro é por onde começar: maior e com os botões cheios. Os outros ficam mais quietos.
            const primeiro = posicao === 0;
            return (
            <li key={i.id} className={cn("group relative flex items-center gap-x-3 sm:gap-x-3.5", primeiro ? "flex-wrap gap-y-3.5 pb-5 pt-3 sm:flex-nowrap" : "py-3.5")}>
              <FotoImovel src={i.foto} className={primeiro ? "size-[4.5rem] sm:h-24 sm:w-32" : "size-14 sm:h-16 sm:w-20"} />
              <div className="min-w-0 flex-1">
                <Link to={i.para} className={cn("line-clamp-2 font-bold leading-snug after:absolute after:inset-0 group-hover:text-gold", primeiro ? "text-lg sm:text-xl" : "text-[0.9375rem] sm:text-base")}>{i.titulo}</Link>
                <p className="line-clamp-2 text-sm text-ink-2">{i.detalhe}</p>
                <p className={cn("text-balance font-semibold", primeiro ? "text-[0.9375rem]" : "text-sm", i.cor)}>{i.quando}</p>
              </div>
              <div className={cn("relative z-[1] flex shrink-0 gap-2", primeiro && "w-full sm:w-auto")}>
                {i.aceitar && <Link to="/corretor/leads" className={cn("inline-flex h-11 items-center justify-center rounded-xl bg-gold-gradient px-4 text-sm font-bold text-[#1a1408]", primeiro && "max-sm:flex-1")}>Aceitar</Link>}
                {!i.aceitar && i.telefone && (
                  <>
                    <a href={linkWhatsApp(i.telefone)} target="_blank" rel="noreferrer" onClick={() => i.onContato?.("whatsapp")} aria-label={`WhatsApp de ${i.nome}`}
                      className={cn("inline-flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition",
                        primeiro ? "bg-[#25D366] px-4 text-[#06210f] hover:brightness-110 max-sm:flex-1" : "w-11 bg-[#25D366]/15 text-[#5fe08f] hover:bg-[#25D366]/25 xl:w-auto xl:px-4")}>
                      <Icon name="messageCircle" className="size-5" /> <span className={primeiro ? undefined : "hidden xl:inline"}>WhatsApp</span>
                    </a>
                    <a href={linkLigar(i.telefone)} onClick={() => i.onContato?.("ligacao")} aria-label={`Ligar para ${i.nome}`}
                      className={cn("inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white/[0.04] text-sm font-semibold transition-colors hover:border-gold", primeiro ? "px-4 max-sm:flex-1" : "w-11")}>
                      <Icon name="phone" className="size-4.5" /> {primeiro && "Ligar"}
                    </a>
                  </>
                )}
              </div>
            </li>
            );
          })}
        </ul>
      )}
      {itens.length > MOSTRAR && (
        <button type="button" onClick={() => setTudo((v) => !v)} className="min-h-12 w-full border-t border-line-soft text-sm font-semibold text-gold hover:bg-white/[0.03]">
          {tudo ? "Mostrar menos" : `Ver mais ${itens.length - MOSTRAR}`}
        </button>
      )}
    </section>
  );
}

/** Posição do corretor na roleta de leads de hoje (lista de chegada da recepção). */
function RoletaDeHoje({ minha }) {
  const s = situacaoDoCorretor(minha);
  if (!s) return null;
  const cor = s.tom === "ok" ? "text-ok" : s.tom === "aviso" ? "text-gold" : "text-ink-3";
  return (
    <section className="flex items-start gap-3 rounded-2xl border border-line bg-card p-4">
      <Icon name="refresh" className={cn("mt-0.5 size-5 shrink-0", cor)} />
      <div className="min-w-0">
        <h2 className="text-[0.9375rem] font-semibold">{s.titulo}</h2>
        <p className="mt-0.5 text-sm text-ink-2">{s.detalhe}</p>
      </div>
    </section>
  );
}

/** Quantos clientes estão em cada etapa e o próximo passo do primeiro de cada uma. */
function CaminhoDaVenda({ leads }) {
  const etapas = useMemo(() => caminhoDaVenda(leads), [leads]);
  if (!etapas.some((e) => e.leads.length)) return null;
  return (
    <section aria-labelledby="caminho-venda" className="rounded-2xl border border-line bg-card px-5 pb-2 pt-4 md:col-span-2 xl:col-span-1">
      <h2 id="caminho-venda" className="mb-3 text-[0.9375rem] font-semibold">Caminho até a venda</h2>
      <ol>
        {etapas.map(({ id, rotulo, passo, leads: [primeiro, ...outros] }, i) => (
          <li key={id} className="group relative flex gap-3 pb-3">
            {i < etapas.length - 1 && <span aria-hidden="true" className="absolute bottom-1 left-[0.8125rem] top-8 w-0.5 rounded-full bg-line" />}
            <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold tabular-nums",
              primeiro ? "bg-gold-gradient text-[#1a1408]" : "border border-line text-ink-2")}>{primeiro ? outros.length + 1 : 0}</span>
            <div className="min-w-0 flex-1 pt-1 text-sm leading-5">
              <p className={primeiro ? "font-semibold" : "text-ink-2"}>{rotulo}</p>
              {primeiro && passo && (
                <Link to={`/corretor/leads?lead=${encodeURIComponent(primeiro.id)}`} className="block text-ink-2 after:absolute after:inset-0 group-hover:text-gold">
                  {primeiro.nome}{outros.length > 0 && ` e mais ${outros.length}`}: {passo}
                </Link>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function CartaoImovel({ e }) {
  const fase = STATUS[e.status];
  return (
    <Link to={`/corretor/empreendimentos/${e.id}`} className="group w-[15.5rem] shrink-0 snap-start overflow-hidden rounded-2xl border border-line bg-card transition-colors hover:border-gold/60 lg:w-auto">
      <span className="block aspect-[16/10] overflow-hidden bg-white/5">
        {e.capa_url && <img src={e.capa_miniatura_url || e.capa_url} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />}
      </span>
      <span className="block p-3.5">
        <b className="block truncate text-[0.9375rem] font-bold group-hover:text-gold">{e.nome}</b>
        <span className="block truncate text-sm text-ink-2">{[e.bairro, e.cidade].filter(Boolean).join(", ")}</span>
        {fase && <span className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-2"><span className="size-2 rounded-full" style={{ background: fase.color }} aria-hidden="true" />{fase.label}</span>}
      </span>
    </Link>
  );
}

export default function CorretorHomePage() {
  usePageTitle("Início");
  const { user } = useOutletContext();

  const { data: empreendimentos } = useAsyncData(listarEmpreendimentos);
  const lista = useMemo(() => empreendimentos ?? [], [empreendimentos]);
  const agenda = useAsyncData(listarAgendamentos);
  const leads = useAsyncData(listarMeusLeads);
  const vendas = useAsyncData(listarVendas);
  const acessos = useAsyncData(listarMeusAcessos);
  const retornos = useAsyncData(listarRetornos);
  const roleta = useAsyncData(minhaRoleta);
  const resumo = useMemo(
    () => resumirInicio({ leads: leads.data ?? [], agendamentos: agenda.data ?? [], vendas: vendas.data ?? [] }),
    [leads.data, agenda.data, vendas.data],
  );
  const agora = useAgora();
  const vistos = useMemo(() => ultimosAcessos(acessos.data ?? [], lista, 4), [acessos.data, lista]);
  const recentes = useMemo(
    () => [...lista].sort((a, b) => (b.atualizado_em ?? "").localeCompare(a.atualizado_em ?? "")).slice(0, 4),
    [lista],
  );
  const imoveis = vistos.length ? vistos : recentes;
  const fotos = useMemo(() => new Map(lista.map((e) => [String(e.id), e.capa_miniatura_url || e.capa_url])), [lista]);
  const carregando = leads.loading || agenda.loading || vendas.loading;
  const numero = (valor) => (carregando ? "…" : valor);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="pb-page-title">{saudacao(agora)}, {user.name.split(" ")[0]}</h1>
        <p className="mt-1 text-[0.9375rem] text-ink-2 first-letter:uppercase">{hojePorExtenso()}</p>
      </header>

      <AvisoNotificacoes usuarioId={user.id} />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        {leads.loading
          ? <div className="h-64 animate-pulse rounded-2xl bg-card" aria-busy="true" />
          : <ParaFazerAgora leads={leads.data ?? []} retornos={retornos.data ?? []} compromissos={compromissosDeHoje(agenda.data, agora)} fotoDe={(e) => fotos.get(String(e?.id))} agora={agora} />}
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-1">
          <RoletaDeHoje minha={roleta.data} />
          <Numeros
            rotulo="Seus números"
            className="pb-numeros-corretor"
            itens={[
              {
                rotulo: "Você já vendeu", valor: numero(brl(resumo.vgvConfirmado)), destaque: true, to: "/corretor/vendas",
                detalhe: carregando ? undefined : resumo.vendasPendentes ? `${plural(resumo.vendasPendentes, "venda aguardando", "vendas aguardando")}, ${brl(resumo.valorPendente)}` : plural(resumo.vendasConfirmadas, "venda confirmada", "vendas confirmadas"),
              },
              { rotulo: "Em atendimento", valor: numero(resumo.leadsEmAtendimento), to: "/corretor/leads" },
              { rotulo: "Visitas na semana", valor: numero(resumo.visitasSemana), to: "/corretor/agenda" },
            ]}
          />
          <CaminhoDaVenda leads={leads.data ?? []} />
        </div>
      </div>

      {imoveis.length > 0 && (
        <section aria-labelledby="imoveis-recentes">
          <div className="flex items-center justify-between gap-3">
            <h2 id="imoveis-recentes" className="text-lg font-bold tracking-tight">{vistos.length ? "Você abriu por último" : "Imóveis atualizados"}</h2>
            <Link to="/corretor/empreendimentos" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-gold hover:underline">Ver todos <Icon name="chevronRight" className="size-4" /></Link>
          </div>
          <div className="-mx-4 mt-1 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-4 lg:overflow-visible lg:px-0">
            {imoveis.map((e) => <CartaoImovel key={e.id} e={e} />)}
          </div>
        </section>
      )}
    </div>
  );
}
