import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { horaRecife } from "@/lib/roleta";
import { cn } from "@/lib/cn";
import { definirApto, listarAtrasados } from "@/services/roleta";

const ATUALIZAR_A_CADA = 60 * 1000;

/** Início do gerente e do diretor: corretores que chegaram depois das 10h e só recebem leads hoje se forem liberados. */
export function LiberarAtrasados({ semCaixa = false }) {
  const [atrasados, setAtrasados] = useState([]);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  const carregar = useCallback(() => listarAtrasados().then(setAtrasados).catch(() => {}), []);

  useEffect(() => {
    carregar();
    const id = setInterval(carregar, ATUALIZAR_A_CADA);
    return () => clearInterval(id);
  }, [carregar]);

  async function mudar(c) {
    setOcupado(true);
    setErro("");
    try {
      await definirApto(c.corretorId, !c.apto);
      await carregar();
    } catch (e) {
      setErro(e.message);
    } finally {
      setOcupado(false);
    }
  }

  if (!atrasados.length) return null;

  return (
    <section className={semCaixa ? "" : "rounded-2xl border border-gold/40 bg-gold/10 p-4"}>
      <h2 className="flex items-center gap-2 text-[0.9375rem] font-semibold">
        <Icon name="clock" className="size-4.5 text-gold" /> Chegaram depois das 10h
      </h2>
      <p className="mt-0.5 text-sm text-ink-2">Só recebem leads da roleta hoje se você liberar. Liberado, o corretor entra na lista de reserva.</p>
      {erro && <p role="alert" className="mt-2 text-xs text-danger">{erro}</p>}
      <ul className="mt-3 space-y-2">
        {atrasados.map((c) => (
          <li key={c.corretorId} className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.045] px-3.5 py-2.5">
            <div className="min-w-0">
              <b className="block truncate text-[0.9375rem] font-semibold">{c.nome}</b>
              <small className="block truncate text-xs text-ink-3">
                Chegou às {horaRecife(c.chegouEm)}{c.equipe ? ` · ${c.equipe}` : ""}{c.apto ? " · liberado" : ""}
              </small>
            </div>
            <button type="button" disabled={ocupado} onClick={() => mudar(c)}
              aria-label={`${c.apto ? "Tirar" : "Liberar"} ${c.nome}`}
              className={cn(
                "h-11 shrink-0 rounded-lg px-3.5 text-sm font-semibold disabled:opacity-50",
                c.apto ? "border border-line text-ink-2" : "bg-gold-gradient text-[#1a1408]",
              )}>
              {c.apto ? "Tirar da roleta" : "Liberar"}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
