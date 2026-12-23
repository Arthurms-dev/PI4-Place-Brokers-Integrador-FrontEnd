import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { Vazio } from "@/components/admin/equipe/ui";
import { Numeros } from "@/components/ui/Numeros";
import { Pendencias } from "@/components/viabilizador/Pendencias";
import { usePageTitle } from "@/hooks/usePageTitle";
import { brl } from "@/lib/format";
import { MSG_SEM_CONSTRUTORA, getOportunidades, plural } from "@/services/viabilizador";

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
        <div className="h-64 animate-pulse rounded-3xl bg-card" />
      </div>
    );
  }

  const produtos = dados?.produtos ?? [];
  const pendentes = produtos.filter((p) => p.pendencias.length > 0);
  const r = dados?.resumo;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-7 lg:space-y-9">
      <header>
        <h1>Olá, {(user.name ?? "").split(" ")[0]}!</h1>
        {dados?.construtora && <p className="mt-1 text-[15px] text-ink-2">Produtos da {dados.construtora.nome} na Place.</p>}
      </header>

      {erro && <p role="alert" className="rounded-2xl bg-danger/15 px-5 py-4 text-[15px]">{erro}</p>}

      {dados && produtos.length === 0 ? (
        <Vazio>{dados.construtora ? `Nenhum empreendimento da ${dados.construtora.nome} cadastrado ainda.` : MSG_SEM_CONSTRUTORA}</Vazio>
      ) : dados && (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-12">
          <div className="space-y-9">
            <section>
              <h2 className="text-xl font-bold tracking-tight">{pendentes.length ? "Para atualizar" : "Tudo em dia"}</h2>
              {pendentes.length === 0 ? (
                <p className="mt-2 text-[15px] text-ink-2">Todos os produtos estão com preço, book e tabela atualizados.</p>
              ) : (
                <ul className="mt-1 divide-y divide-line">
                  {pendentes.map((p) => (
                    <li key={p.id} className="py-3">
                      <p className="truncate text-base font-semibold">{p.nome}</p>
                      <Pendencias lista={p.pendencias} />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-xl font-bold tracking-tight">Mais procurados em 30 dias</h2>
                <Link to="/viabilizador/oportunidades" className="inline-flex min-h-11 items-center text-sm text-ink-2 underline decoration-line underline-offset-4 hover:text-ink">Ver todos</Link>
              </div>
              <ol className="mt-1 divide-y divide-line">
                {produtos.slice(0, 3).map((p) => (
                  <li key={p.id} className="py-3.5">
                    <p className="truncate text-base font-semibold">{p.nome}</p>
                    <p className="text-sm text-ink-2">{plural(p.visualizacoes, "visualização", "visualizações")}, {plural(p.leads, "lead", "leads")} e {plural(p.visitas, "visita", "visitas")}</p>
                  </li>
                ))}
              </ol>
            </section>
          </div>
          <Numeros
            destaque={{ to: "/viabilizador/oportunidades", rotulo: "Leads em 30 dias", valor: r.leads, detalhe: `de ${plural(r.visualizacoes, "visualização", "visualizações")} no site` }}
            linhas={[
              { to: "/viabilizador/oportunidades", rotulo: "Visitas marcadas", valor: r.visitas },
              { to: "/viabilizador/oportunidades", rotulo: "Vendas confirmadas", valor: brl(r.vgv) },
              { to: "/viabilizador/produtos", rotulo: "Meus produtos", valor: r.produtos },
            ]}
          />
        </div>
      )}
    </div>
  );
}
