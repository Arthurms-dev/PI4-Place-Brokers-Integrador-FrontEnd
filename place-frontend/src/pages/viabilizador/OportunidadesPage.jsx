import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Meter } from "@/components/admin/dashboard/charts";
import { Selo, Vazio } from "@/components/admin/equipe/ui";
import { FotoImovel } from "@/components/ui/FotoImovel";
import { Numeros } from "@/components/ui/Numeros";
import Contagem from "@/components/ui/Contagem";
import { usePageTitle } from "@/hooks/usePageTitle";
import { ESCALA_MINIMA, MSG_SEM_CONSTRUTORA, getOportunidades } from "@/services/viabilizador";
import { brl } from "@/lib/format";

const PERIODOS = [[7, "7 dias"], [30, "30 dias"], [90, "90 dias"]];

/** Os números do produto em linha, sem uma caixinha para cada um. */
function Resultados({ p, className }) {
  return (
    <dl className={`flex-wrap gap-x-3 gap-y-2 max-sm:justify-between sm:gap-x-6 ${className}`}>
      {[["Visualizações", p.visualizacoes], ["Leads", p.leads], ["Visitas", p.visitas], ["Vendas", p.vendas.confirmadas], ["VGV", brl(p.vendas.vgv)]].map(([rotulo, valor]) => (
        <div key={rotulo}>
          <dt className="text-xs text-ink-2">{rotulo}</dt>
          <dd className="text-sm font-bold tabular-nums sm:text-[0.9375rem]">{valor}</dd>
        </div>
      ))}
    </dl>
  );
}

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
    <div className="space-y-5">
      <div className="animate-fade-up flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="pb-page-title">Oportunidades</h1>
          <p className="text-sm text-ink-2">A procura pelos seus produtos: visualização vale 1 ponto, lead 5 e visita marcada 8.</p>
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
        <div key={dias} className="space-y-4">
          <Numeros itens={[
            { rotulo: "VGV confirmado", valor: <Contagem valor={r.vgv} formato={(n) => brl(n)} />, destaque: true },
            { rotulo: "Visualizações", valor: <Contagem valor={r.visualizacoes} formato={(n) => Math.round(n)} /> },
            { rotulo: "Leads", valor: <Contagem valor={r.leads} formato={(n) => Math.round(n)} /> },
            { rotulo: "Visitas marcadas", valor: <Contagem valor={r.visitas} formato={(n) => Math.round(n)} /> },
          ]} />

          <ul className="space-y-3">
            {produtos.map((p, i) => (
              <li key={p.id} style={{ animationDelay: `${Math.min(i, 6) * 55}ms` }} className="animate-fade-up space-y-3 rounded-2xl border border-line bg-card p-4">
                <div className="flex gap-4">
                  <FotoImovel src={p.capaUrl} className="h-20 w-24 sm:h-28 sm:w-40" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-bold tracking-tight sm:text-lg">{i + 1}. {p.nome}</h3>
                        <p className="truncate text-sm text-ink-2">{[p.bairro, p.cidade].filter(Boolean).join(", ")}</p>
                      </div>
                      <p className="shrink-0 text-right text-xl font-bold leading-tight text-gold tabular-nums">{p.pontuacao}<span className="block text-xs font-normal text-ink-2">{p.pontuacao === 1 ? "ponto" : "pontos"}</span></p>
                    </div>
                    <Meter pct={(p.pontuacao / maior) * 100} atraso={i * 70} className="mt-3" />
                    <Resultados p={p} className="mt-3 hidden sm:flex" />
                  </div>
                </div>
                <Resultados p={p} className="flex sm:hidden" />
                {!p.disponivel && (p.leads > 0 || p.visitas > 0) && (
                  <p className="flex flex-wrap items-center gap-2 text-sm text-amber-300">
                    <Selo tom="alerta">Atenção</Selo> Há procura, mas o produto está marcado como esgotado.
                    <Link to="/viabilizador/produtos" className="inline-flex min-h-11 items-center text-gold hover:underline">Revisar</Link>
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}