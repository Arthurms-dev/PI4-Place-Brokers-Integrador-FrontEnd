import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { getDesempenho, reatribuirLead } from "@/services/gerente";
import { duracao } from "@/lib/duracao";

const ATUALIZAR_A_CADA = 60 * 1000;

function LeadParado({ lead, membros, onRepassado }) {
  const [destino, setDestino] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const opcoes = membros.filter((m) => m.ativo !== false && m.id !== lead.corretor.id);

  async function repassar() {
    if (!destino) return;
    setEnviando(true);
    setErro("");
    try {
      await reatribuirLead(lead.id, destino);
      onRepassado(lead.id, opcoes.find((m) => m.id === destino)?.nome);
    } catch (e) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <li className="space-y-2.5 rounded-xl bg-white/[0.045] px-3.5 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <b className="block truncate text-[0.9375rem] font-semibold">{lead.nome}</b>
          <small className="block truncate text-sm text-ink-2">
            com {lead.corretor.nome}{lead.empreendimento ? `, ${lead.empreendimento}` : ""}
          </small>
        </div>
        <span className={cn("shrink-0 text-sm font-semibold", lead.minutos >= 60 ? "text-[#ff8a80]" : "text-gold")}>
          há {duracao(lead.minutos)}
        </span>
      </div>
      {opcoes.length > 0 && (
        <div className="flex gap-2 sm:max-w-md">
          <select value={destino} onChange={(e) => setDestino(e.target.value)} aria-label={`Repassar ${lead.nome} para`}
            className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-card-2 px-2.5 text-sm text-ink outline-none focus:border-gold scheme-dark">
            <option value="">Repassar para…</option>
            {opcoes.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
          </select>
          <button type="button" onClick={repassar} disabled={!destino || enviando}
            className="h-11 shrink-0 rounded-lg bg-gold-gradient px-3.5 text-sm font-semibold text-[#1a1408] disabled:opacity-50">
            {enviando ? "..." : "Repassar"}
          </button>
        </div>
      )}
      {erro && <p role="alert" className="text-xs text-danger">{erro}</p>}
    </li>
  );
}

/** Leads parados e tempo de resposta da equipe nos últimos 30 dias, atualizados sozinhos. */
export function useAtendimentoEquipe() {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState("");

  const carregar = useCallback(() => {
    getDesempenho().then((d) => { setDados(d); setErro(""); }).catch((e) => setErro(e.message));
  }, []);

  useEffect(() => {
    carregar();
    const id = setInterval(carregar, ATUALIZAR_A_CADA);
    return () => clearInterval(id);
  }, [carregar]);

  const tirarDosParados = (id) => setDados((d) => ({ ...d, semAtendimento: d.semAtendimento.filter((x) => x.id !== id) }));
  return { dados, erro, tirarDosParados };
}

/** Leads parados (sem ligação nem WhatsApp há 15 min ou mais), com repasse manual. */
export function LeadsParados({ membros, atendimento }) {
  const [aviso, setAviso] = useState("");
  const [todos, setTodos] = useState(false);
  const lista = atendimento.dados?.semAtendimento ?? [];
  if (!lista.length && !aviso) return null;
  return (
    <section>
      <h2 className="flex items-center gap-2 text-[0.9375rem] font-semibold">
        <Icon name="clock" className="size-4.5 text-[#ff8a80]" />
        {lista.length === 1 ? "1 lead sem atendimento" : `${lista.length} leads sem atendimento`}
      </h2>
      <p className="mt-0.5 text-sm text-ink-2">Sem ligação nem WhatsApp há {atendimento.dados.limiteMin} min ou mais. Cobre o corretor ou repasse.</p>
      {aviso && <p role="status" className="mt-2 text-sm text-ok">{aviso}</p>}
      <ul className="mt-3 grid gap-2 lg:grid-cols-2">
        {(todos ? lista : lista.slice(0, 4)).map((l) => (
          <LeadParado key={l.id} lead={l} membros={membros}
            onRepassado={(id, nome) => {
              atendimento.tirarDosParados(id);
              setAviso(`Lead repassado${nome ? ` para ${nome}` : ""}.`);
            }} />
        ))}
      </ul>
      {!todos && lista.length > 4 && (
        <button type="button" onClick={() => setTodos(true)} className="mt-1 min-h-11 text-sm font-medium text-gold hover:underline">Ver os {lista.length}</button>
      )}
    </section>
  );
}

/** Tempo de resposta de cada corretor nos últimos 30 dias. */
export function TabelaAtendimento({ atendimento }) {
  const { dados, erro } = atendimento;
  if (erro && !dados) return <p className="rounded-2xl border border-line bg-card px-4 py-3 text-sm text-ink-2">Não foi possível carregar o atendimento da equipe agora.</p>;
  if (!dados) return <div className="h-32 animate-pulse rounded-2xl bg-card" aria-busy="true" />;

  const { corretores, equipe, limiteMin, dias } = dados;
  const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : "—");

  return (
    <section className="rounded-2xl border border-line bg-card p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[0.9375rem] font-semibold">Atendimento nos últimos {dias} dias</h2>
        <p className="text-xs text-ink-3">
          Equipe: {equipe.recebidos} leads · {pct(equipe.atendidos, equipe.recebidos)} atendidos · 1º contato em {duracao(equipe.tempoRespostaMin)}
        </p>
      </div>
      {corretores.length === 0 ? (
        <p className="py-6 text-center text-sm text-ink-3">Nenhum corretor na equipe ainda.</p>
      ) : (
        <>
        <ul className="divide-y divide-line-soft sm:hidden">
          {corretores.map((c) => (
            <li key={c.id} className="py-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <b className="truncate text-sm font-medium">{c.nome}</b>
                <span className={cn("shrink-0 text-sm tabular-nums", c.tempoRespostaMin != null && c.tempoRespostaMin > limiteMin ? "text-amber-300" : c.tempoRespostaMin != null ? "text-ok" : "text-ink-3")}>
                  1º contato {duracao(c.tempoRespostaMin)}
                </span>
              </div>
              <p className="text-xs text-ink-3">
                {c.recebidos} leads · {pct(c.atendidos, c.recebidos)} atendidos · {c.visitas} {c.visitas === 1 ? "visita" : "visitas"} · {c.vendas} {c.vendas === 1 ? "venda" : "vendas"}
              </p>
            </li>
          ))}
        </ul>
        <div className="hidden sm:block">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-ink-3">
              <tr>
                <th className="pb-2 font-medium">Corretor</th>
                <th className="pb-2 text-right font-medium">Leads</th>
                <th className="pb-2 text-right font-medium">Atendidos</th>
                <th className="pb-2 text-right font-medium" title="Mediana do tempo entre receber o lead e ligar ou chamar no WhatsApp">1º contato</th>
                <th className="pb-2 text-right font-medium">Visitas</th>
                <th className="pb-2 text-right font-medium">Vendas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              {corretores.map((c) => (
                <tr key={c.id}>
                  <td className="py-2.5 pr-3">{c.nome}</td>
                  <td className="py-2.5 text-right tabular-nums">{c.recebidos}</td>
                  <td className="py-2.5 text-right tabular-nums">{pct(c.atendidos, c.recebidos)}</td>
                  <td className={cn("py-2.5 text-right tabular-nums", c.tempoRespostaMin != null && c.tempoRespostaMin > limiteMin ? "text-amber-300" : c.tempoRespostaMin != null ? "text-ok" : "text-ink-3")}>
                    {duracao(c.tempoRespostaMin)}
                  </td>
                  <td className="py-2.5 text-right tabular-nums">{c.visitas}</td>
                  <td className="py-2.5 text-right tabular-nums">{c.vendas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
      <p className="mt-3 text-xs text-ink-3">O 1º contato conta quando o corretor liga ou chama no WhatsApp pelo botão do app.</p>
    </section>
  );
}
