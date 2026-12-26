import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { Meter } from "@/components/admin/dashboard/charts";
import { Vazio } from "@/components/admin/equipe/ui";
import { FotoImovel } from "@/components/ui/FotoImovel";
import { Numeros } from "@/components/ui/Numeros";
import Contagem from "@/components/ui/Contagem";
import { usePageTitle } from "@/hooks/usePageTitle";
import { ESCALA_MINIMA, LINK_PENDENCIA, MSG_SEM_CONSTRUTORA, ROTULO_PENDENCIA, getOportunidades, plural } from "@/services/viabilizador";
import { brl } from "@/lib/format";


/** "Sem preço informado, sem localização no mapa" */
function emFrase(pendencias) {
  return pendencias.map((k, i) => (i ? ROTULO_PENDENCIA[k].charAt(0).toLowerCase() + ROTULO_PENDENCIA[k].slice(1) : ROTULO_PENDENCIA[k])).join(", ");
}

/** Leva para a tela que resolve a pendência; a que só o admin resolve não tem botão. */
function Resolver({ pendencias, nome }) {
  const k = pendencias.find((x) => LINK_PENDENCIA[x]);
  if (!k) return <span className="shrink-0 text-xs text-ink-2">com o admin</span>;
  return (
    <Link to={LINK_PENDENCIA[k]} aria-label={`Resolver ${nome}`} className="inline-flex h-11 shrink-0 items-center rounded-xl border border-gold/50 px-4 text-sm font-semibold text-gold transition-colors hover:bg-gold/10">
      Resolver
    </Link>
  );
}

function Bloco({ titulo, acao, atraso = 0, children }) {
  return (
    <section style={{ animationDelay: `${atraso}ms` }} className="animate-fade-up rounded-2xl border border-line bg-card p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold tracking-tight">{titulo}</h2>
        {acao}
      </div>
      {children}
    </section>
  );
}

export default function ViabilizadorInicioPage() {
  usePageTitle("Início");
  const { user } = useOutletContext();
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    getOportunidades(30).then(setDados).catch((e) => setErro(e.message));
  }, []);

  if (!dados && !erro) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Carregando">
        <div className="h-11 w-64 animate-pulse rounded-xl bg-card" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-card" />)}</div>
        <div className="h-64 animate-pulse rounded-2xl bg-card" />
      </div>
    );
  }

  const produtos = dados?.produtos ?? [];
  const pendentes = produtos.filter((p) => p.pendencias.length > 0);
  const top = produtos.slice(0, 3);
  const maior = Math.max(...top.map((p) => p.pontuacao), ESCALA_MINIMA);
  const r = dados?.resumo;

  return (
    <div className="space-y-5">
      <div className="animate-fade-up">
        <h1 className="pb-page-title">Olá, {(user.name ?? "").split(" ")[0]}</h1>
        <p className="text-sm text-ink-2">{dados?.construtora ? `${dados.construtora.nome}, últimos 30 dias` : "Últimos 30 dias"}</p>
      </div>

      {erro && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">{erro}</p>}

      {dados && produtos.length === 0 ? (
        <Vazio>{dados.construtora ? `Nenhum empreendimento da ${dados.construtora.nome} cadastrado ainda.` : MSG_SEM_CONSTRUTORA}</Vazio>
      ) : dados && (
        <>
          <Numeros itens={[
            { rotulo: "VGV confirmado", valor: <Contagem valor={r.vgv} formato={(n) => brl(n)} />, destaque: true },
            { rotulo: "Visualizações", valor: <Contagem valor={r.visualizacoes} formato={(n) => Math.round(n)} /> },
            { rotulo: "Leads", valor: <Contagem valor={r.leads} formato={(n) => Math.round(n)} /> },
            { rotulo: "Meus produtos", valor: <Contagem valor={r.produtos} formato={(n) => Math.round(n)} />, to: "/viabilizador/produtos" },
          ]} />

          <div className="grid gap-4 lg:grid-cols-2">
            <Bloco titulo={pendentes.length ? `Para atualizar (${pendentes.length})` : "Tudo em dia"} atraso={140} acao={null}>
              {pendentes.length === 0 ? (
                <p className="py-6 text-center text-sm text-ink-3">Nenhuma pendência nos seus produtos. Bom trabalho!</p>
              ) : (
                <ul className="divide-y divide-line-soft">
                  {pendentes.map((p) => (
                    <li key={p.id} className="flex items-center gap-3.5 py-3.5 first:pt-0 last:pb-0">
                      <FotoImovel src={p.capaUrl} className="size-14 sm:h-16 sm:w-20" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[0.9375rem] font-bold">{p.nome}</p>
                        <p className="text-sm text-gold">{emFrase(p.pendencias)}</p>
                      </div>
                      <Resolver pendencias={p.pendencias} nome={p.nome} />
                    </li>
                  ))}
                </ul>
              )}
            </Bloco>

            <Bloco titulo="Mais procurados" atraso={200} acao={<Link to="/viabilizador/oportunidades" className="inline-flex min-h-11 items-center text-sm text-gold hover:underline">Ver todos</Link>}>
              <ul className="space-y-4">
                {top.map((p, i) => (
                  <li key={p.id} className="flex items-center gap-3.5">
                    <FotoImovel src={p.capaUrl} className="h-16 w-20" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.9375rem] font-bold">{p.nome}</p>
                      <p className="text-sm text-ink-2 sm:truncate">{plural(p.visualizacoes, "visualização", "visualizações")}, {plural(p.leads, "lead", "leads")}, {plural(p.visitas, "visita", "visitas")}</p>
                      <Meter pct={(p.pontuacao / maior) * 100} atraso={i * 80} className="mt-2" />
                    </div>
                  </li>
                ))}
              </ul>
            </Bloco>
          </div>
        </>
      )}
    </div>
  );
}