import { useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { cn } from "@/lib/cn";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useAgora } from "@/components/leads/AtendimentoLead";
import { AvisoNotificacoes } from "@/components/leads/AvisoNotificacoes";
import { BotaoDestaque, BotoesDeContato, Destaque } from "@/components/corretor/Destaque";
import { SeuDia } from "@/components/corretor/SeuDia";
import { listarEmpreendimentos, STATUS } from "@/services/empreendimentos";
import { listarAgendamentos } from "@/services/agenda";
import { compromissosDeHoje, localDoCompromisso } from "@/lib/agendaCalendario";
import { leadsEsperando, resumirInicio, ultimosAcessos } from "@/lib/inicioCorretor";
import { atualizarStatusLead, listarMeusLeads } from "@/services/meusLeads";
import { listarVendas } from "@/services/vendas";
import { listarMeusAcessos } from "@/services/eventos";
import { listarRetornos, registrarAtividade } from "@/services/leadAtividades";
import { chegadaDoLead, tempoDesde, urgencia } from "@/lib/atendimento";
import { minhaRoleta } from "@/services/roleta";
import { esperandoAceite } from "@/lib/aceite";
import { situacaoDoCorretor } from "@/lib/roleta";
import { brl } from "@/lib/format";

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const hojePorExtenso = () => new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
const saudacao = (agora) => (agora.getHours() < 12 ? "Bom dia" : agora.getHours() < 18 ? "Boa tarde" : "Boa noite");
const horario = (iso) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

/** Primeiro o cliente que espera há mais tempo; sem espera, o próximo compromisso; sem nada, tudo em dia. */
function ProximoPasso({ leads, compromissos, fotoDe, agora }) {
  const [atendidos, setAtendidos] = useState(() => new Set());
  const [lead, ...outros] = leadsEsperando(leads, atendidos);

  if (lead) {
    const aceitar = esperandoAceite(lead);
    const contato = (tipo) => {
      registrarAtividade(lead.id, {
        tipo,
        descricao: tipo === "ligacao" ? "Ligou para o cliente pelo app." : "Abriu a conversa no WhatsApp pelo app.",
      }).catch(() => {});
      atualizarStatusLead(lead.id, "em_atendimento").catch(() => {});
      setAtendidos((s) => new Set(s).add(lead.id));
    };
    return (
      <div>
        <Destaque
          foto={fotoDe(lead.empreendimento)}
          urgente={urgencia(chegadaDoLead(lead), agora) === "atrasado"}
          situacao={`Esperando contato ${tempoDesde(chegadaDoLead(lead), agora)}`}
          titulo={aceitar ? "Novo lead da roleta" : lead.nome}
          detalhe={lead.empreendimento?.nome ? `Quer saber do ${lead.empreendimento.nome}` : "Interesse geral, sem imóvel escolhido"}
        >
          {aceitar && <BotaoDestaque to="/corretor/leads">Aceitar lead</BotaoDestaque>}
          {!aceitar && lead.telefone && <BotoesDeContato nome={lead.nome} telefone={lead.telefone} onContato={contato} />}
        </Destaque>
        {outros.length > 0 && (
          <Link to="/corretor/leads" className="mt-3 flex min-h-11 items-center justify-between gap-4 px-1 text-[15px] text-ink-2 hover:text-ink">
            <span className="min-w-0 truncate">
              Depois: {esperandoAceite(outros[0]) ? "lead da roleta" : outros[0].nome}, {tempoDesde(chegadaDoLead(outros[0]), agora)}
            </span>
            <span className="shrink-0 underline decoration-line underline-offset-4">Ver os {outros.length + 1}</span>
          </Link>
        )}
      </div>
    );
  }

  const proximo = compromissos.find((c) => new Date(c.dataHora) >= agora);
  if (proximo) {
    return (
      <Destaque foto={fotoDe(proximo.empreendimento)} situacao={`Seu próximo compromisso é às ${horario(proximo.dataHora)}`} titulo={proximo.cliente?.nome ?? "Cliente"} detalhe={localDoCompromisso(proximo)}>
        <BotaoDestaque to="/corretor/agenda">Abrir na agenda</BotaoDestaque>
      </Destaque>
    );
  }
  return (
    <Destaque situacao="Nenhum cliente esperando" titulo="Tudo em dia" detalhe="Aproveite para pegar um lead parado ou retomar uma conversa.">
      <BotaoDestaque to="/corretor/painel">Ver leads para pegar</BotaoDestaque>
    </Destaque>
  );
}

function Numeros({ resumo, carregando }) {
  const linhas = [
    { to: "/corretor/leads", rotulo: "Clientes em atendimento", valor: resumo.leadsEmAtendimento },
    { to: "/corretor/agenda", rotulo: "Visitas nesta semana", valor: resumo.visitasSemana },
    { to: "/corretor/vendas", rotulo: "Vendas aguardando confirmação", valor: resumo.vendasPendentes },
  ];
  return (
    <section aria-label="Seus números" className="self-start rounded-3xl bg-card p-6">
      <Link to="/corretor/vendas" className="block hover:text-gold">
        <span className="block text-sm text-ink-2">Você já vendeu</span>
        <strong className="mt-1 block text-[2rem] font-bold leading-tight tracking-tight">{carregando ? "…" : brl(resumo.vgvConfirmado)}</strong>
        <span className="block text-sm text-ink-2">{carregando ? "\u00a0" : `em ${plural(resumo.vendasConfirmadas, "venda confirmada", "vendas confirmadas")}`}</span>
      </Link>
      <ul className="mt-5 border-t border-line">
        {linhas.map((l) => (
          <li key={l.rotulo} className="border-b border-line-soft last:border-0">
            <Link to={l.to} className="flex min-h-13 items-center justify-between gap-4 text-[15px] text-ink-2 hover:text-ink">
              {l.rotulo} <b className="text-lg font-bold tabular-nums text-ink">{carregando ? "…" : l.valor}</b>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Posição do corretor na roleta de hoje (lista de chegada da recepção). */
function Roleta({ minha }) {
  const s = situacaoDoCorretor(minha);
  if (!s) return null;
  return (
    <p className="max-w-md text-sm text-ink-2 lg:text-right">
      <b className={cn("block text-[15px] font-semibold", s.tom === "ok" ? "text-ok" : s.tom === "aviso" ? "text-gold" : "text-ink")}>{s.titulo}</b>
      {/* No celular, com tudo certo, só o título: o cliente que espera vem antes. */}
      <span className={cn(s.tom === "ok" && "max-lg:hidden")}>{s.detalhe}</span>
    </p>
  );
}

function CartaoImovel({ e }) {
  const fase = STATUS[e.status];
  return (
    <Link to={`/corretor/empreendimentos/${e.id}`} className="group w-[17rem] shrink-0 snap-start lg:w-auto">
      <div className="aspect-[16/10] overflow-hidden rounded-2xl bg-card">
        {e.capa_url && <img src={e.capa_miniatura_url || e.capa_url} alt="" loading="lazy" className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />}
      </div>
      <b className="mt-3 block truncate text-base font-semibold group-hover:text-gold">{e.nome}</b>
      <span className="block truncate text-sm text-ink-2">{[fase?.label, e.bairro].filter(Boolean).join(", ")}</span>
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
  const imoveis = useMemo(
    () => [...lista].sort((a, b) => (b.atualizado_em ?? "").localeCompare(a.atualizado_em ?? "")).slice(0, 4),
    [lista],
  );

  const mostrados = vistos.length ? vistos : imoveis;

  const fotos = useMemo(() => new Map(lista.map((e) => [String(e.id), e.capa_url])), [lista]);
  const compromissos = compromissosDeHoje(agenda.data, agora);
  const fimDoDia = new Date(agora);
  fimDoDia.setHours(23, 59, 59, 999);
  const dia = [
    ...(retornos.data ?? []).filter((r) => new Date(r.proximoContatoEm) <= fimDoDia).map((r) => ({
      id: `r${r.atividadeId}`, quando: new Date(r.proximoContatoEm), atrasado: r.atrasado, para: "/corretor/leads", nome: r.nome, telefone: r.telefone,
      titulo: `Retornar para ${r.nome}`, detalhe: [r.nota, r.empreendimento?.nome].filter(Boolean).join(". "),
    })),
    ...compromissos.map((c) => ({
      id: `c${c.id}`, quando: new Date(c.dataHora), para: "/corretor/agenda",
      titulo: `${c.tipo === "visita_imovel" ? "Visita" : "Reunião"} com ${c.cliente?.nome ?? "cliente"}`, detalhe: localDoCompromisso(c),
    })),
  ].sort((a, b) => a.quando - b.quando);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-7 lg:space-y-9">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div>
          <h1>{saudacao(agora)}, {user.name.split(" ")[0]}</h1>
          <p className="mt-1 text-[15px] text-ink-2 first-letter:uppercase">{hojePorExtenso()}</p>
        </div>
        <Roleta minha={roleta.data} />
      </header>

      {!leads.loading && <ProximoPasso leads={leads.data ?? []} compromissos={compromissos} fotoDe={(e) => fotos.get(String(e?.id))} agora={agora} />}

      <AvisoNotificacoes usuarioId={user.id} />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-12">
        <SeuDia itens={dia} agora={agora} />
        <Numeros resumo={resumo} carregando={leads.loading || agenda.loading || vendas.loading} />
      </div>

      {mostrados.length > 0 && (
        <section>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-xl font-bold tracking-tight">{vistos.length ? "Você abriu por último" : "Imóveis atualizados"}</h2>
            <Link to="/corretor/empreendimentos" className="inline-flex min-h-11 items-center text-sm text-ink-2 underline decoration-line underline-offset-4 hover:text-ink">Ver todos</Link>
          </div>
          <div className="-mx-4 mt-2 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
            {mostrados.map((e) => <CartaoImovel key={e.id} e={e} />)}
          </div>
        </section>
      )}
    </div>
  );
}
