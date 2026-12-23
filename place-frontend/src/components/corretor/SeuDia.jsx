import { Link } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import { linkLigar } from "@/lib/atendimento";

const hora = (d) => d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

const diaOuHora = (d, agora) => (d.toDateString() === agora.toDateString() ? hora(d) : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }));

/** Retornos e compromissos de hoje numa linha do tempo só, com a hora de agora no lugar certo. */
export function SeuDia({ itens, agora }) {
  const depois = itens.findIndex((i) => i.quando > agora);
  const posicao = depois === -1 ? itens.length : depois;
  const linha = [...itens.slice(0, posicao), { id: "agora" }, ...itens.slice(posicao)];

  return (
    <section>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-xl font-bold tracking-tight">Seu dia</h2>
        <Link to="/corretor/agenda" className="inline-flex min-h-11 items-center text-sm text-ink-2 underline decoration-line underline-offset-4 hover:text-ink">Abrir agenda</Link>
      </div>
      {itens.length === 0 ? (
        <p className="mt-2 rounded-2xl bg-card px-5 py-6 text-[15px] text-ink-2">Nada marcado para hoje. Que tal chamar um cliente para visitar um decorado?</p>
      ) : (
        <ol aria-label="Seu dia" className="mt-2">
          {linha.map((i) => i.id === "agora" ? (
            <li key="agora" className="flex items-center gap-4 py-1" aria-label={`Agora, ${hora(agora)}`}>
              <span className="w-12 shrink-0 text-right text-[13px] font-bold tabular-nums text-gold">{hora(agora)}</span>
              <span className="size-2.5 shrink-0 rounded-full bg-gold" />
              <span className="h-px flex-1 bg-gold/50" />
            </li>
          ) : (
            <li key={i.id} className="flex items-stretch gap-4">
              <span className={`w-12 shrink-0 pt-4 text-right text-[15px] font-bold tabular-nums ${i.atrasado ? "text-[#ff9d94]" : "text-ink"}`}>{diaOuHora(i.quando, agora)}</span>
              <span className="relative w-2.5 shrink-0" aria-hidden="true">
                <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-line" />
                <span className={`absolute left-0 top-[1.35rem] size-2.5 rounded-full border-2 bg-page ${i.atrasado ? "border-danger" : "border-ink-3"}`} />
              </span>
              <div className="flex min-w-0 flex-1 items-center gap-3 py-3">
                <Link to={i.para} className="min-w-0 flex-1 hover:text-gold">
                  <b className="block truncate text-base font-semibold">{i.titulo}</b>
                  <span className="block text-sm text-ink-2">{i.atrasado && <span className="text-[#ff9d94]">Atrasado. </span>}{i.detalhe}</span>
                </Link>
                {i.telefone && (
                  <a href={linkLigar(i.telefone)} aria-label={`Ligar para ${i.nome}`} className="grid size-12 shrink-0 place-items-center rounded-full border border-line text-ink transition-colors hover:border-gold hover:text-gold">
                    <Icon name="phone" className="size-5" />
                  </a>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
