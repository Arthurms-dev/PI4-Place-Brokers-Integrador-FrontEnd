import { Link, useOutletContext } from "react-router-dom";
import { Meter } from "@/components/admin/dashboard/charts";
import { Selo, Vazio } from "@/components/admin/equipe/ui";
import Contagem from "@/components/ui/Contagem";
import { FotoImovel } from "@/components/ui/FotoImovel";
import { Numeros } from "@/components/ui/Numeros";
import { AvisoComLink, PrecisaDeVoce } from "@/components/ui/PrecisaDeVoce";
import { useFotos } from "@/hooks/useFotos";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useDadosEquipe } from "./useDadosEquipe";
import { LeadsParados, TabelaAtendimento, useAtendimentoEquipe } from "@/components/gerente/AtendimentoEquipe";
import { AvisoNotificacoes } from "@/components/leads/AvisoNotificacoes";
import { AprovarClientes } from "@/components/clientes/AprovarClientes";
import { LiberarAtrasados } from "@/components/roleta/LiberarAtrasados";
import { prazoFalado, vaiSairDaLista } from "@/lib/filaLeads";
import { brl } from "@/lib/format";

const mesmoDia = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const hora = (iso) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const dia = (iso) => new Date(iso).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });

function Bloco({ titulo, acao, atraso = 0, children }) {
  return (
    <section style={{ animationDelay: `${atraso}ms` }} className="animate-fade-up rounded-2xl border border-line bg-card p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-base font-bold tracking-tight">{titulo}</h2>
        {acao}
      </div>
      {children}
    </section>
  );
}

export default function GerenteInicioPage() {
  usePageTitle("Início");
  const { user } = useOutletContext();
  const { equipes, membros, leads, vendas, agenda, carregando, erro } = useDadosEquipe();
  const atendimento = useAtendimentoEquipe();
  const fotoDe = useFotos();

  if (carregando) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Carregando">
        <div className="h-11 w-64 animate-pulse rounded-xl bg-card" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-card" />)}</div>
        <div className="h-64 animate-pulse rounded-2xl bg-card" />
      </div>
    );
  }

  const primeiroNome = (user.name ?? "").split(" ")[0];
  const confirmadas = vendas.filter((v) => v.status === "confirmada");
  const pendentes = vendas.filter((v) => v.status === "pendente");
  const vgv = confirmadas.reduce((t, v) => t + Number(v.valor), 0);
  const agora = new Date();
  const visitasHoje = agenda.filter((a) => mesmoDia(a.dataHora, agora) && a.status !== "cancelado").length;
  const proximas = agenda.filter((a) => new Date(a.dataHora) >= agora && ["agendado", "confirmado"].includes(a.status)).sort((a, b) => new Date(a.dataHora) - new Date(b.dataHora)).slice(0, 5);

  const ranking = membros
    .map((m) => {
      const dele = confirmadas.filter((v) => v.corretor_id === m.id);
      return { id: m.id, nome: m.nome, vgv: dele.reduce((t, v) => t + Number(v.valor), 0), vendas: dele.length, leads: leads.filter((l) => l.corretor?.id === m.id).length };
    })
    .sort((a, b) => b.vgv - a.vgv);
  const maior = Math.max(...ranking.map((r) => r.vgv), 1);

  // Encerrar é do corretor; o gerente confere os dos últimos 3 dias.
  const encerrados = leads.filter((l) => l.encerradoPeloCorretor && agora - new Date(l.saidaEm) < 3 * 86400000);
  // Sem conversa, o lead sai da lista do corretor e vai para o painel: dá tempo de cobrar ou repassar.
  const saindo = leads.filter(vaiSairDaLista).sort((a, b) => new Date(a.vaiAoPainelEm) - new Date(b.vaiAoPainelEm));
  const deQuem = [...new Set(saindo.map((l) => l.corretor?.nome).filter(Boolean))].join(", ");
  const paraDistribuir = leads.filter((l) => l.comGerente).length;
  const indicadores = [
    { rotulo: "VGV confirmado da equipe", valor: <Contagem valor={vgv} formato={(n) => brl(n)} />, destaque: true, to: "/gerente/vendas" },
    { rotulo: "Vendas confirmadas", valor: <Contagem valor={confirmadas.length} />, to: "/gerente/vendas" },
    { rotulo: "Leads novos", valor: <Contagem valor={leads.filter((l) => l.status === "novo").length} />, to: "/gerente/leads" },
    { rotulo: "Visitas hoje", valor: <Contagem valor={visitasHoje} />, to: "/gerente/agendamentos" },
  ];

  return (
    <div className="space-y-5">
      <div className="animate-fade-up">
        <h1 className="pb-page-title">Olá, {primeiroNome}</h1>
        <p className="text-sm text-ink-2">{equipes.length ? `${equipes.map((e) => e.nome).join(", ")}, ${membros.length} ${membros.length === 1 ? "corretor" : "corretores"}` : "Acompanhe a sua equipe."}</p>
      </div>

      {erro && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">{erro}</p>}

      <AvisoNotificacoes usuarioId={user.id} titulo="Receba os avisos da equipe no celular"
        texto="Lead que não foi aceito a tempo, lead para você distribuir e cliente para aprovar, mesmo com o site fechado." />

      {!equipes.length ? (
        <Vazio>Você ainda não tem uma equipe. Peça ao admin para atribuir você como gerente de uma equipe em Equipe → Equipes da Place.</Vazio>
      ) : (
        <>
          <PrecisaDeVoce>
            <LeadsParados membros={membros} atendimento={atendimento} />
            {saindo.length > 0 && (
              <AvisoComLink icone="clock" titulo={saindo.length === 1 ? "1 lead parado vai para o painel" : `${saindo.length} leads parados vão para o painel`} texto={`${saindo.length === 1 ? `Está com ${deQuem}. O prazo` : `Estão com ${deQuem}. O primeiro prazo`} ${prazoFalado(saindo[0].vaiAoPainelEm, agora)}.`} to="/gerente/leads" acao="Ver leads" />
            )}
            {encerrados.length > 0 && (
              <AvisoComLink icone="check" titulo={encerrados.length === 1 ? "1 lead encerrado pelo corretor" : `${encerrados.length} leads encerrados pelos corretores`} texto="Nos últimos 3 dias. Confira o motivo e reabra se for o caso." to="/gerente/leads?status=perdido" acao="Conferir" />
            )}
            {paraDistribuir > 0 && (
              <AvisoComLink icone="users" titulo={paraDistribuir === 1 ? "1 lead com você para distribuir" : `${paraDistribuir} leads com você para distribuir`} texto="Escolha o corretor que vai atender." to="/gerente/leads" acao="Distribuir" />
            )}
            {pendentes.length > 0 && (
              <AvisoComLink icone="chart" titulo={pendentes.length === 1 ? "1 venda para confirmar" : `${pendentes.length} vendas para confirmar`} texto={`${brl(pendentes.reduce((t, v) => t + Number(v.valor), 0))} esperando a sua confirmação.`} to="/gerente/vendas" acao="Decidir" />
            )}
            <AprovarClientes semCaixa />
            <LiberarAtrasados semCaixa />
          </PrecisaDeVoce>

          <Numeros rotulo="Números da equipe" itens={indicadores} />

          <div className="grid gap-4 lg:grid-cols-2">
            <Bloco titulo="Desempenho da equipe (VGV confirmado)" atraso={180} acao={<Link to="/gerente/equipe" className="inline-flex min-h-11 items-center whitespace-nowrap text-sm text-gold hover:underline">Ver equipe</Link>}>
              {ranking.length === 0 ? (
                <p className="py-6 text-center text-sm text-ink-3">Nenhum corretor na equipe ainda.</p>
              ) : (
                <ul className="space-y-4">
                  {ranking.map((r, i) => (
                    <li key={r.id}>
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="truncate">{r.nome}</span>
                        <span className="shrink-0 text-ink-2">{brl(r.vgv)} <span className="ml-1 text-xs text-ink-3">{r.vendas} {r.vendas === 1 ? "venda" : "vendas"} · {r.leads} {r.leads === 1 ? "lead" : "leads"} no total</span></span>
                      </div>
                      <Meter pct={(r.vgv / maior) * 100} atraso={i * 70} className="mt-1.5" />
                    </li>
                  ))}
                </ul>
              )}
            </Bloco>

            <Bloco titulo="Próximas visitas" atraso={240} acao={<Link to="/gerente/agendamentos" className="inline-flex min-h-11 items-center text-sm text-gold hover:underline">Ver agenda</Link>}>
              {proximas.length === 0 ? (
                <p className="py-6 text-center text-sm text-ink-3">Nenhuma visita marcada para os próximos dias.</p>
              ) : (
                <ul className="divide-y divide-line-soft">
                  {proximas.map((a) => (
                    <li key={a.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="w-20 shrink-0">
                        <p className="font-bold tabular-nums text-gold">{hora(a.dataHora)}</p>
                        <p className="text-xs text-ink-2 first-letter:uppercase">{dia(a.dataHora)}</p>
                      </div>
                      <FotoImovel src={fotoDe(a.empreendimento)} className="hidden h-12 w-16 sm:grid" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{a.cliente?.nome ?? "—"}</p>
                        <p className="truncate text-xs text-ink-3">{a.corretor?.nome} · {a.tipo === "visita_imovel" ? a.empreendimento?.nome ?? "Imóvel" : a.local ?? "Escritório"}</p>
                      </div>
                      <Selo tom={a.status === "confirmado" ? "azul" : "neutro"}>{a.status === "confirmado" ? "Confirmado" : "Agendado"}</Selo>
                    </li>
                  ))}
                </ul>
              )}
            </Bloco>
          </div>

          <TabelaAtendimento atendimento={atendimento} />
        </>
      )}
    </div>
  );
}
