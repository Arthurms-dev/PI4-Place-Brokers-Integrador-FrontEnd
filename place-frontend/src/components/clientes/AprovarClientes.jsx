import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { formatarTelefone } from "@/lib/atendimento";
import { decidirCliente, listarClientesParaAprovar } from "@/services/aprovacoes";

const dataCurta = (iso) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });

/** Gerente e admin: clientes que o corretor cadastrou. Até a aprovação, não recebem visita nem venda. */
export function AprovarClientes({ onDecidido, semCaixa = false }) {
  const [clientes, setClientes] = useState([]);
  const [recusando, setRecusando] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;
    listarClientesParaAprovar().then((l) => ativo && setClientes(l)).catch(() => {});
    return () => {
      ativo = false;
    };
  }, []);

  async function decidir(c, aprovado) {
    setOcupado(true);
    setErro("");
    try {
      await decidirCliente(c.id, aprovado);
      setClientes((l) => l.filter((x) => x.id !== c.id));
      onDecidido?.(c.id, aprovado);
    } catch (e) {
      setErro(e.message);
    } finally {
      setOcupado(false);
      setRecusando(null);
    }
  }

  if (!clientes.length) return null;

  return (
    <section className={semCaixa ? "" : "rounded-2xl border border-gold/40 bg-gold/10 p-4"}>
      <h2 className="flex items-center gap-2 text-[0.9375rem] font-semibold">
        <Icon name="userPlus" className="size-4.5 text-gold" />
        {clientes.length === 1 ? "1 cliente para aprovar" : `${clientes.length} clientes para aprovar`}
      </h2>
      <p className="mt-0.5 text-sm text-ink-2">Cadastrados pelo próprio corretor. Confira se não são de uma base da Place antes de aprovar.</p>
      {erro && <p role="alert" className="mt-2 text-xs text-danger">{erro}</p>}
      <ul className="mt-3 grid gap-2 lg:grid-cols-2">
        {clientes.map((c) => (
          <li key={c.id} className="space-y-2.5 rounded-xl bg-white/[0.045] px-3.5 py-3">
            <div className="min-w-0">
              <b className="block truncate text-[0.9375rem] font-semibold">{c.nome}</b>
              <span className="block text-sm tabular-nums text-ink-2">{c.telefone ? formatarTelefone(c.telefone) : "Sem telefone"}</span>
              <small className="block truncate text-xs text-ink-3">{c.corretor?.nome ?? "Sem corretor"} · cadastrado em {dataCurta(c.criadoEm)}</small>
            </div>
            {c.observacoes && <p className="text-xs text-ink-2">{c.observacoes}</p>}
            {recusando === c.id && <p className="text-xs text-ink-2">Recusar apaga este cadastro da carteira de {c.corretor?.nome ?? "quem cadastrou"}.</p>}
            <div className="grid grid-cols-2 gap-2">
              {recusando === c.id ? (
                <>
                  <button type="button" onClick={() => setRecusando(null)} className="h-11 rounded-lg border border-line text-sm text-ink-2">Voltar</button>
                  <button type="button" disabled={ocupado} onClick={() => decidir(c, false)} aria-label={`Confirmar recusa de ${c.nome}`}
                    className="h-11 rounded-lg bg-danger text-sm font-semibold text-white disabled:opacity-50">Recusar</button>
                </>
              ) : (
                <>
                  <button type="button" onClick={() => setRecusando(c.id)} aria-label={`Recusar ${c.nome}`}
                    className="h-11 rounded-lg border border-danger/40 text-sm text-danger">Recusar</button>
                  <button type="button" disabled={ocupado} onClick={() => decidir(c, true)} aria-label={`Aprovar ${c.nome}`}
                    className="h-11 rounded-lg bg-gold-gradient text-sm font-semibold text-[#1a1408] disabled:opacity-50">Aprovar</button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
