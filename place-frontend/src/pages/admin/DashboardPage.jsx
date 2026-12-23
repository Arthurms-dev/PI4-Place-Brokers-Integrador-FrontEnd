import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Delta } from "@/components/ui/Delta";
import { Icon } from "@/components/ui/Icon";
import { Resumo } from "@/components/ui/Resumo";
import { AreaChart, BarChart, Meter } from "@/components/admin/dashboard/charts";
import { usePageTitle } from "@/hooks/usePageTitle";
import { brl, formatNumber } from "@/lib/format";
import { getDashboardData } from "@/services/dashboard";
import { intervaloDoFiltro, rotuloDoIntervalo } from "@/lib/periodoDashboard";
import { listarEmpreendimentos } from "@/services/empreendimentos";
import { SeletorPeriodo } from "@/components/admin/periodo/SeletorPeriodo";
import { getDiretoria } from "@/services/diretor";

const DashMapa = lazy(() => import("@/components/admin/dashboard/DashMapa"));

function Painel({ titulo, subtitulo, className = "", children }) {
  return (
    <section className={`min-w-0 ${className}`}>
      <h2 className="text-lg font-bold tracking-tight">{titulo}</h2>
      {subtitulo && <p className="mt-0.5 text-[15px] text-ink-2">{subtitulo}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** Variação só quando há período anterior para comparar. */
const comparado = (k) => (k.delta ? <span className="flex items-center gap-1.5"><Delta value={k.delta} /> que antes</span> : null);

const Vazio = ({ children }) => <p className="py-8 text-center text-sm text-ink-3">{children}</p>;

function Esqueleto() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Carregando indicadores">
      <div className="h-16 max-w-2xl animate-pulse rounded-2xl bg-card" />
      <div className="h-80 animate-pulse rounded-2xl bg-card" />
    </div>
  );
}

export default function DashboardPage() {
  // Diretor: a API já devolve só a diretoria dele e sem os leads de clientes.
  const user = useOutletContext()?.user;
  const ehDiretor = user?.cargo === "diretor";
  usePageTitle("Indicadores");
  // 90 dias por padrão: no ambiente de teste, 30 dias compara o histórico de demonstração com o uso real e mostra tudo caindo.
  const [filtro, setFiltro] = useState({ tipo: "dias", dias: 90 });
  const intervalo = useMemo(() => {
    const r = intervaloDoFiltro(filtro);
    return { de: r.de, ate: r.ate };
  }, [filtro]);
  const [dados, setDados] = useState(null);
  const [empreendimentos, setEmpreendimentos] = useState([]);
  // Diretor: mostra de qual diretoria são os números (ou avisa que a conta ainda não tem uma).
  const [diretoria, setDiretoria] = useState(undefined);
  useEffect(() => {
    if (!ehDiretor) return;
    getDiretoria().then((d) => setDiretoria(d.diretoria ?? null)).catch(() => setDiretoria(undefined));
  }, [ehDiretor]);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(true);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro("");
    try {
      setDados(await getDashboardData(intervalo));
    } catch (e) {
      setErro(e.message ?? "Falha ao carregar o dashboard");
    } finally {
      setCarregando(false);
    }
  }, [intervalo]);

  useEffect(() => {
    carregar();
  }, [carregar]);
  useEffect(() => {
    listarEmpreendimentos().then(setEmpreendimentos).catch(() => setEmpreendimentos([]));
  }, []);

  const pontos = useMemo(() => {
    const vistas = new Map((dados?.topProperties ?? []).map((t) => [t.id, t.views]));
    return empreendimentos
      .filter((e) => e.latitude != null && e.longitude != null)
      .map((e) => ({ id: e.id, title: e.nome ?? e.title, city: e.cidade, state: e.uf, latitude: e.latitude, longitude: e.longitude, views: vistas.get(e.id) ?? 0 }));
  }, [empreendimentos, dados]);

  const maxViews = Math.max(...(dados?.topProperties ?? []).map((t) => t.views), 1);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1>Indicadores</h1>
          <p className="mt-1 text-[15px] text-ink-2">{rotuloDoIntervalo(intervalo)}.{ehDiretor ? " O VGV é da sua diretoria; o resto é da Place toda." : ""}</p>
        </div>
        <SeletorPeriodo filtro={filtro} onMudar={setFiltro} />
      </div>

      {ehDiretor && diretoria === null && (
        <p role="status" className="rounded-xl border border-gold/40 bg-gold/10 px-4 py-3 text-sm text-gold">
          Sua conta ainda não está ligada a uma diretoria, por isso o VGV aparece zerado. Peça ao admin para escolher a diretoria em Equipe › Acessos internos.
        </p>
      )}

      {erro && (
        <div role="alert" className="rounded-2xl border border-danger/40 bg-danger/10 p-4 text-sm">
          <p className="text-danger">{erro}</p>
          <p className="mt-1 text-xs text-ink-2">Atualize a página ou tente de novo em alguns minutos.</p>
          <button type="button" onClick={carregar} className="mt-3 inline-flex h-11 items-center gap-2 rounded-xl border border-line px-4 text-sm hover:border-gold">
            <Icon name="refresh" className="size-4" /> Tentar de novo
          </button>
        </div>
      )}

      {carregando && !dados && <Esqueleto />}

      {dados && (
        <div key={`${intervalo.de}-${intervalo.ate}`} className={`space-y-12 transition-opacity duration-300 ${carregando ? "opacity-60" : "opacity-100"}`}>
          <Resumo itens={dados.kpis.map((k) => [k.id === "vgv" ? (ehDiretor ? "VGV da sua diretoria" : "VGV confirmado") : k.label, k.id === "vgv" ? brl(k.value) : formatNumber(k.value, k.id === "rating" ? 1 : 0), comparado(k)])} />

          <div className="grid gap-x-16 gap-y-10 lg:grid-cols-3">
            <Painel titulo="Acessos no site" subtitulo="Visitantes por dia no período" className={dados.rating.total ? "lg:col-span-2" : "lg:col-span-3"}>
              <AreaChart dados={dados.visits} rotulo="acessos" />
            </Painel>

            {dados.rating.total > 0 && <Painel titulo="Avaliações de clientes" subtitulo={dados.rating.total ? `${dados.rating.total} avaliações` : undefined}>
              {(
                <div>
                  <div className="mb-4 flex items-end gap-2">
                    <span className="text-4xl font-bold">{formatNumber(dados.rating.average, 1)}</span>
                    <span className="mb-1.5 text-sm text-ink-3">de 5</span>
                  </div>
                  <ul className="space-y-2.5">
                    {dados.rating.distribution.map((d, i) => (
                      <li key={d.stars} className="flex items-center gap-3 text-xs text-ink-2">
                        <span className="w-8 shrink-0">{d.stars} ★</span>
                        <Meter pct={d.percent} atraso={i * 80} className="flex-1" />
                        <span className="w-9 shrink-0 text-right">{d.percent}%</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Painel>}
          </div>

          <div className="grid gap-x-16 gap-y-10 lg:grid-cols-5">
            <Painel titulo="Imóveis mais procurados" subtitulo="Por visualizações" className="lg:col-span-2">
              {dados.topProperties.length === 0 ? (
                <Vazio>Nenhuma visualização de empreendimento no período.</Vazio>
              ) : (
                <ol className="space-y-4">
                  {dados.topProperties.map((t, i) => (
                    <li key={t.id} className="flex items-center gap-3">
                      <span className="w-4 shrink-0 text-xs font-semibold text-ink-3">{i + 1}</span>
                      {t.imageUrl ? (
                        <img src={t.imageUrl} alt="" loading="lazy" className="size-12 shrink-0 rounded-xl object-cover" />
                      ) : (
                        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-gold/15 text-gold"><Icon name="home" className="size-5" /></span>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-base font-semibold">{t.title}</span>
                          <span className="shrink-0 text-[15px] font-semibold tabular-nums">{formatNumber(t.views)}</span>
                        </div>
                        <div className="truncate text-sm text-ink-2">{t.city}</div>
                        <Meter pct={(t.views / maxViews) * 100} atraso={i * 90} className="mt-1.5" />
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </Painel>

            <Painel titulo="Onde o interesse está" subtitulo="Empreendimentos no mapa; a bolha cresce com as visualizações" className="lg:col-span-3">
              <div className="h-72 overflow-hidden rounded-2xl sm:h-80">
                {pontos.length === 0 ? (
                  <Vazio>Cadastre empreendimentos com latitude e longitude para vê-los no mapa.</Vazio>
                ) : (
                  <Suspense fallback={<div className="grid size-full place-items-center text-sm text-ink-3">Carregando mapa…</div>}>
                    <DashMapa pontos={pontos} />
                  </Suspense>
                )}
              </div>
            </Painel>
          </div>

          <Painel titulo="Visitas e reuniões" subtitulo={`${dados.bookingsTotal} no período`}>
            <BarChart dados={dados.bookings} rotulo="agendamentos" />
          </Painel>
        </div>
      )}
    </div>
  );
}