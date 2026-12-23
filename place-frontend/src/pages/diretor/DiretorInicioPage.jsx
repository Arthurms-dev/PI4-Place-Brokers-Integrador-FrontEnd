import { Link, useOutletContext } from "react-router-dom";
import { Vazio } from "@/components/admin/equipe/ui";
import { AvisoNotificacoes } from "@/components/leads/AvisoNotificacoes";
import { LiberarAtrasados } from "@/components/roleta/LiberarAtrasados";
import { Numeros } from "@/components/ui/Numeros";
import { usePageTitle } from "@/hooks/usePageTitle";
import { tempoDesde } from "@/lib/atendimento";
import { brl } from "@/lib/format";
import { interesseDoLead } from "@/lib/precoCatalogo";
import { useDadosDiretoria } from "./useDadosDiretoria";

const LINK = "inline-flex min-h-11 items-center text-sm text-ink-2 underline decoration-line underline-offset-4 hover:text-ink";
const contar = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

function LinhaDoLead({ lead, detalhe }) {
  return (
    <li>
      <Link to={`/diretor/leads?lead=${lead.id}`} className="flex min-h-16 items-center justify-between gap-4 py-3 hover:text-gold">
        <span className="min-w-0">
          <b className="block truncate text-base font-semibold">{lead.nome}</b>
          <span className="block truncate text-sm text-ink-2">{detalhe}</span>
        </span>
        <span className="shrink-0 text-sm text-ink-2">{tempoDesde(lead.criadoEm)}</span>
      </Link>
    </li>
  );
}

/** O que depende do diretor primeiro; acessos e procura do site ficam em Indicadores. */
export default function DiretorInicioPage() {
  usePageTitle("Início");
  const { user } = useOutletContext();
  const { diretoria, equipes, membros, leads, vendas, carregando, erro } = useDadosDiretoria();

  if (carregando) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Carregando">
        <div className="h-11 w-64 animate-pulse rounded-xl bg-card" />
        <div className="h-64 animate-pulse rounded-3xl bg-card" />
      </div>
    );
  }

  const paraDistribuir = leads.filter((l) => l.comGerente);
  const novos = leads.filter((l) => l.status === "novo" && !l.comGerente).sort((a, b) => new Date(a.criadoEm) - new Date(b.criadoEm));
  const confirmadas = vendas.filter((v) => v.status === "confirmada");

  return (
    <div className="mx-auto w-full max-w-6xl space-y-7 lg:space-y-9">
      <header>
        <h1>Olá, {(user.name ?? "").split(" ")[0]}!</h1>
        {diretoria && <p className="mt-1 text-[15px] text-ink-2">{diretoria.nome}: {contar(equipes.length, "equipe", "equipes")} e {contar(membros.length, "corretor", "corretores")}</p>}
      </header>

      {erro && <p role="alert" className="rounded-2xl bg-danger/15 px-5 py-4 text-[15px]">{erro}</p>}

      <AvisoNotificacoes usuarioId={user.id} titulo="Receba os avisos da diretoria no celular"
        texto="O celular toca quando um lead ficar com você para distribuir, mesmo com o site fechado." />

      {!erro && !diretoria ? (
        <Vazio>Sua conta ainda não está ligada a uma diretoria. Peça ao admin para escolher a diretoria em Equipe › Acessos internos.</Vazio>
      ) : !erro && (
        <>
          <div className="grid gap-5 empty:hidden lg:grid-cols-2 lg:items-start">
            {paraDistribuir.length > 0 && (
              <section className="rounded-3xl border border-gold/40 bg-gold/10 p-5">
                <h2 className="text-lg font-bold">{paraDistribuir.length === 1 ? "1 lead para você distribuir" : `${paraDistribuir.length} leads para você distribuir`}</h2>
                <p className="mt-1 text-[15px] text-ink-2">Ninguém com foco no empreendimento estava na roleta. Toque para escolher o corretor.</p>
                <ul className="mt-1 divide-y divide-line">
                  {paraDistribuir.slice(0, 4).map((l) => <LinhaDoLead key={l.id} lead={l} detalhe={interesseDoLead(l)} />)}
                </ul>
              </section>
            )}
            <LiberarAtrasados />
          </div>

          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-12">
            <section>
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-xl font-bold tracking-tight">Leads novos há mais tempo</h2>
                <Link to="/diretor/leads" className={LINK}>Ver todos</Link>
              </div>
              {novos.length === 0 ? (
                <p className="mt-2 rounded-2xl bg-card px-5 py-6 text-[15px] text-ink-2">Nenhum lead novo esperando atendimento.</p>
              ) : (
                <ul className="mt-1 divide-y divide-line">
                  {novos.slice(0, 5).map((l) => <LinhaDoLead key={l.id} lead={l} detalhe={`${interesseDoLead(l)}, com ${l.corretor?.nome ?? "ninguém"}`} />)}
                </ul>
              )}
            </section>
            <Numeros
              destaque={{ to: "/diretor/vendas", rotulo: "A diretoria já vendeu", valor: brl(confirmadas.reduce((t, v) => t + Number(v.valor), 0)), detalhe: `em ${contar(confirmadas.length, "venda confirmada", "vendas confirmadas")}` }}
              linhas={[
                { to: "/diretor/vendas", rotulo: "Vendas esperando confirmação", valor: vendas.filter((v) => v.status === "pendente").length },
                { to: "/diretor/leads", rotulo: "Leads novos", valor: novos.length },
                { to: "/diretor/leads", rotulo: "Em atendimento", valor: leads.filter((l) => l.status === "em_atendimento").length },
              ]}
            />
          </div>
        </>
      )}
    </div>
  );
}
