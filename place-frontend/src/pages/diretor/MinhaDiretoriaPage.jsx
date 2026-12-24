import { useMemo } from "react";
import { Selo, Vazio } from "@/components/admin/equipe/ui";
import { Icon } from "@/components/ui/Icon";
import { usePageTitle } from "@/hooks/usePageTitle";
import { linkWhatsApp } from "@/lib/atendimento";
import { useDadosDiretoria } from "./useDadosDiretoria";
import { brl } from "@/lib/format";


function Ranking({ titulo, itens }) {
  const max = Math.max(...itens.map((i) => i.vgv), 1);
  return (
    <section className="animate-fade-up rounded-2xl border border-line bg-card p-5">
      <h2 className="mb-4 text-[0.9375rem] font-semibold">{titulo}</h2>
      {itens.length === 0 ? (
        <p className="text-sm text-ink-3">Nenhuma venda confirmada ainda.</p>
      ) : (
        <ol className="space-y-3">
          {itens.map((i, n) => (
            <li key={i.id} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate"><span className="mr-2 text-ink-3">{n + 1}</span>{i.nome}</span>
                <span className="shrink-0 font-semibold text-gold">{brl(i.vgv)}<span className="font-normal text-ink-2">, {i.qtd} {i.qtd === 1 ? "venda" : "vendas"}</span></span>
              </div>
              <div className="h-1.5 rounded-full bg-white/5"><div className="h-full rounded-full bg-gold" style={{ width: `${(i.vgv / max) * 100}%` }} /></div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/** Só leitura: equipes, gerentes e ranking de VGV confirmado da diretoria do diretor. */
export default function MinhaDiretoriaPage() {
  usePageTitle("Minha diretoria");
  const { diretoria, equipes, membros, vendas, carregando, erro } = useDadosDiretoria();

  const { porEquipe, porCorretor } = useMemo(() => {
    const confirmadas = vendas.filter((v) => v.status === "confirmada");
    const equipeDe = new Map(membros.map((m) => [m.id, m.equipeId]));
    const somar = (chave, nome) => {
      const m = new Map();
      for (const v of confirmadas) {
        const id = chave(v);
        if (!id) continue;
        const atual = m.get(id) ?? { id, nome: nome(id, v), vgv: 0, qtd: 0 };
        atual.vgv += Number(v.valor);
        atual.qtd += 1;
        m.set(id, atual);
      }
      return [...m.values()].sort((a, b) => b.vgv - a.vgv);
    };
    return {
      porEquipe: somar((v) => equipeDe.get(v.corretor_id ?? v.corretor?.id), (id) => equipes.find((e) => e.id === id)?.nome ?? "Equipe"),
      porCorretor: somar((v) => v.corretor_id ?? v.corretor?.id, (id, v) => v.corretor?.nome ?? membros.find((m) => m.id === id)?.nome ?? "Corretor"),
    };
  }, [vendas, membros, equipes]);

  const vgvDe = (id) => porEquipe.find((p) => p.id === id)?.vgv ?? 0;

  if (carregando) return <div className="grid gap-3 lg:grid-cols-2" aria-busy="true">{[0, 1, 2, 3].map((i) => <div key={i} className="h-32 animate-pulse rounded-2xl bg-card" />)}</div>;

  return (
    <div className="space-y-5">
      <div className="animate-fade-up">
        <h1 className="pb-page-title">{diretoria?.nome ?? "Minha diretoria"}</h1>
        <p className="text-sm text-ink-2">O resultado de cada equipe. Quem monta as equipes é o admin.</p>
      </div>
      {erro && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">{erro}</p>}

      {!diretoria ? (
        <Vazio>Sua conta ainda não está ligada a uma diretoria. Peça ao admin para escolher a diretoria em Equipe › Acessos internos.</Vazio>
      ) : equipes.length === 0 ? (
        <Vazio>Nenhuma equipe na sua diretoria ainda. O admin liga as equipes à diretoria em Equipe › Equipes da Place.</Vazio>
      ) : (
        <>
          <ul className="grid gap-3 lg:grid-cols-2">
            {[...equipes].sort((x, y) => Number(Boolean(x.gerente)) - Number(Boolean(y.gerente)) || vgvDe(y.id) - vgvDe(x.id)).map((e) => {
              const corretores = membros.filter((m) => m.equipeId === e.id);
              const venda = porEquipe.find((p) => p.id === e.id);
              return (
                <li key={e.id} className={`animate-fade-up flex min-w-0 flex-col gap-4 rounded-2xl border bg-card p-4 sm:p-5 ${e.gerente ? "border-line" : "border-gold/60"}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-bold tracking-tight">{e.nome}</h2>
                      <p className="truncate text-sm text-ink-2">{e.gerente ? `Gerente ${e.gerente.nome}` : <span className="font-semibold text-gold">Sem gerente ainda</span>}</p>
                    </div>
                    {e.sede && <Selo tom="neutro">{e.sede}</Selo>}
                  </div>
                  <dl className="grid grid-cols-[1.6fr_1fr_1fr] gap-3">
                    {[["VGV confirmado", brl(venda?.vgv ?? 0), true], ["Vendas", venda?.qtd ?? 0], ["Corretores", corretores.length]].map(([rotulo, valor, destaque]) => (
                      <div key={rotulo} className="min-w-0">
                        <dt className="text-xs text-ink-2">{rotulo}</dt>
                        <dd className={`truncate text-lg font-bold tabular-nums tracking-tight sm:text-xl ${destaque ? "text-gold" : ""}`}>{valor}</dd>
                      </div>
                    ))}
                  </dl>
                  {corretores.length > 0 && <p className="line-clamp-2 text-sm text-ink-2">{corretores.map((c) => c.nome).join(", ")}</p>}
                  {e.gerente?.telefone && (
                    <a href={linkWhatsApp(e.gerente.telefone)} target="_blank" rel="noreferrer" className="mt-auto inline-flex h-11 w-fit items-center gap-2 rounded-xl bg-[#25D366] px-4 text-sm font-semibold text-[#06210f] transition hover:brightness-110">
                      <Icon name="messageCircle" className="size-4.5" /> Falar com {e.gerente.nome.split(" ")[0]}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
          <Ranking titulo="VGV por corretor" itens={porCorretor} />
        </>
      )}
    </div>
  );
}
