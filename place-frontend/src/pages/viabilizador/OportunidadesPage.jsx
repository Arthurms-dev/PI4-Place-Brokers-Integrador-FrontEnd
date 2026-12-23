import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Meter } from "@/components/admin/dashboard/charts";
import { Vazio } from "@/components/admin/equipe/ui";
import { usePageTitle } from "@/hooks/usePageTitle";
import { ESCALA_MINIMA, MSG_SEM_CONSTRUTORA, getOportunidades } from "@/services/viabilizador";
import { brl } from "@/lib/format";

const PERIODOS = [[7, "7 dias"], [30, "30 dias"], [90, "90 dias"]];

export default function OportunidadesPage() {
  usePageTitle("Oportunidades");
  const [dias, setDias] = useState(30);
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;
    setErro("");
    getOportunidades(dias).then((d) => ativo && setDados(d)).catch((e) => ativo && setErro(e.message));
    return () => {
      ativo = false;
    };
  }, [dias]);

  const produtos = dados?.produtos ?? [];
  const maior = Math.max(...produtos.map((p) => p.pontuacao), ESCALA_MINIMA);
  const r = dados?.resumo;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1>Oportunidades</h1>
          <p className="mt-1 max-w-2xl text-[15px] text-ink-2">A procura por cada produto seu, do mais para o menos procurado.</p>
        </div>
        <div className="flex rounded-xl border border-line p-0.5" role="group" aria-label="Período">
          {PERIODOS.map(([d, rotulo]) => (
            <button key={d} type="button" onClick={() => setDias(d)} aria-pressed={dias === d} className={`h-11 rounded-lg px-4 text-sm font-medium transition-colors ${dias === d ? "bg-gold/15 text-gold" : "text-ink-2 hover:text-ink"}`}>{rotulo}</button>
          ))}
        </div>
      </div>

      {erro && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">{erro}</p>}

      {!dados && !erro ? (
        <div className="space-y-3" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-card" />)}</div>
      ) : dados && produtos.length === 0 ? (
        <Vazio>{dados.construtora ? `Nenhum empreendimento da ${dados.construtora.nome} cadastrado ainda.` : MSG_SEM_CONSTRUTORA}</Vazio>
      ) : dados && (
        <div key={dias} className="space-y-7">
          <dl className="grid grid-cols-2 gap-x-8 gap-y-5 sm:flex sm:gap-12">
            {[["Visualizações", r.visualizacoes], ["Leads", r.leads], ["Visitas marcadas", r.visitas], ["Vendas confirmadas", brl(r.vgv)]].map(([rotulo, valor]) => (
              <div key={rotulo} className="flex flex-col-reverse">
                <dt className="text-sm text-ink-2">{rotulo}</dt>
                <dd className="text-2xl font-bold tabular-nums tracking-tight">{valor}</dd>
              </div>
            ))}
          </dl>

          <ol className="divide-y divide-line border-t border-line">
            {produtos.map((p) => (
              <li key={p.id} className="py-5">
                <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
                  <div className="min-w-0 flex-1 basis-64">
                    <h2 className="truncate text-lg font-bold">{p.nome}</h2>
                    <p className="truncate text-sm text-ink-2">{p.bairro}, {p.cidade}</p>
                    <Meter pct={(p.pontuacao / maior) * 100} className="mt-2.5 max-w-sm" />
                  </div>
                  <dl className="flex gap-6 max-sm:w-full max-sm:justify-between">
                    {[["Visualizações", p.visualizacoes], ["Leads", p.leads], ["Visitas", p.visitas], ["Vendas", p.vendas.confirmadas]].map(([rotulo, valor]) => (
                      <div key={rotulo} className="flex flex-col-reverse">
                        <dt className="text-[13px] text-ink-2">{rotulo}</dt>
                        <dd className="text-lg font-bold tabular-nums">{valor}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="w-32 text-[13px] text-ink-2 max-sm:w-full max-sm:text-[15px]">Vendeu <b className="text-base font-bold tabular-nums text-ink sm:block">{brl(p.vendas.vgv)}</b></p>
                </div>
                {!p.disponivel && (p.leads > 0 || p.visitas > 0) && (
                  <p className="mt-3 flex flex-wrap items-center gap-x-2 text-[15px] text-gold">
                    Há procura, mas o produto está marcado como esgotado.
                    <Link to="/viabilizador/produtos" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-ink">Revisar</Link>
                  </p>
                )}
              </li>
            ))}
          </ol>
          <p className="text-sm text-ink-3">A ordem e a barra mostram a procura: visita marcada pesa mais que lead, e lead pesa mais que visualização.</p>
        </div>
      )}
    </div>
  );
}
