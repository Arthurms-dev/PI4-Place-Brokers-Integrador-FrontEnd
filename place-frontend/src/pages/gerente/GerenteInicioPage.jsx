import { Link, useOutletContext } from "react-router-dom";
import { Vazio } from "@/components/admin/equipe/ui";
import { Numeros } from "@/components/ui/Numeros";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useDadosEquipe } from "./useDadosEquipe";
import { AtendimentoEquipe } from "@/components/gerente/AtendimentoEquipe";
import { AvisoNotificacoes } from "@/components/leads/AvisoNotificacoes";
import { AprovarClientes } from "@/components/clientes/AprovarClientes";
import { LiberarAtrasados } from "@/components/roleta/LiberarAtrasados";
import { brl } from "@/lib/format";
import { quandoFalado } from "@/lib/filaLeads";

const mesmoDia = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const LINK = "inline-flex min-h-11 items-center text-sm text-ink-2 underline decoration-line underline-offset-4 hover:text-ink";

export default function GerenteInicioPage() {
  usePageTitle("Início");
  const { user } = useOutletContext();
  const { equipes, membros, leads, vendas, agenda, carregando, erro } = useDadosEquipe();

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

  const novos = leads.filter((l) => l.status === "novo").length;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-7 lg:space-y-9">
      <header>
        <h1>Olá, {primeiroNome}!</h1>
        <p className="mt-1 text-[15px] text-ink-2">{equipes.length ? `${equipes.map((e) => e.nome).join(", ")}: ${membros.length} ${membros.length === 1 ? "corretor" : "corretores"}` : "Acompanhe a sua equipe."}</p>
      </header>

      {erro && <p role="alert" className="rounded-2xl bg-danger/15 px-5 py-4 text-[15px]">{erro}</p>}

      <AvisoNotificacoes usuarioId={user.id} titulo="Receba os avisos da equipe no celular"
        texto="Lead que não foi aceito a tempo, lead para você distribuir e cliente para aprovar, mesmo com o site fechado." />

      {!equipes.length ? (
        <Vazio>Você ainda não tem uma equipe. Peça ao admin para atribuir você como gerente de uma equipe em Equipe → Equipes da Place.</Vazio>
      ) : (
        <>
          {/* O que depende do gerente vem primeiro; cada bloco some quando não há nada para resolver. */}
          <AtendimentoEquipe membros={membros}>
            <div className="grid gap-5 empty:hidden lg:grid-cols-2 lg:items-start">
            <LiberarAtrasados />
            <AprovarClientes />
            {pendentes.length > 0 && (
              <section className="rounded-3xl border border-gold/40 bg-gold/10 p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <h2 className="text-lg font-bold">{pendentes.length === 1 ? "1 venda esperando a sua confirmação" : `${pendentes.length} vendas esperando a sua confirmação`}</h2>
                  <Link to="/gerente/vendas" className={LINK}>Conferir vendas</Link>
                </div>
                <ul className="divide-y divide-line">
                  {pendentes.slice(0, 3).map((v) => (
                    <li key={v.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-semibold">{v.empreendimento?.nome ?? "Empreendimento"}</p>
                        <p className="truncate text-sm text-ink-2">{v.corretor?.nome}, cliente {v.cliente?.nome}</p>
                      </div>
                      <span className="shrink-0 text-base font-bold tabular-nums">{brl(v.valor)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            </div>

            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-12">
              <section>
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="text-xl font-bold tracking-tight">Próximas visitas e reuniões</h2>
                  <Link to="/gerente/agendamentos" className={LINK}>Abrir agenda</Link>
                </div>
                {proximas.length === 0 ? (
                  <p className="mt-2 rounded-2xl bg-card px-5 py-6 text-[15px] text-ink-2">Nenhuma visita marcada para os próximos dias.</p>
                ) : (
                  <ul className="mt-1 divide-y divide-line">
                    {proximas.map((a) => (
                      <li key={a.id} className="py-3.5">
                        <p className="text-sm font-semibold text-gold first-letter:uppercase">{quandoFalado(a.dataHora, agora)}{a.status === "confirmado" ? "" : ", falta confirmar"}</p>
                        <p className="truncate text-base font-semibold">{a.cliente?.nome ?? "Cliente"}</p>
                        <p className="truncate text-sm text-ink-2">{a.tipo === "visita_imovel" ? a.empreendimento?.nome ?? "Imóvel" : a.local ?? "Escritório"}, com {a.corretor?.nome}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              <Numeros
                destaque={{ to: "/gerente/vendas", rotulo: "A equipe já vendeu", valor: brl(vgv), detalhe: `em ${confirmadas.length} ${confirmadas.length === 1 ? "venda confirmada" : "vendas confirmadas"}` }}
                linhas={[
                  { to: "/gerente/leads", rotulo: "Leads novos", valor: novos },
                  { to: "/gerente/agendamentos", rotulo: "Visitas e reuniões hoje", valor: visitasHoje },
                  { to: "/gerente/vendas", rotulo: "Vendas para confirmar", valor: pendentes.length },
                ]}
              />
            </div>
          </AtendimentoEquipe>
        </>
      )}
    </div>
  );
}
