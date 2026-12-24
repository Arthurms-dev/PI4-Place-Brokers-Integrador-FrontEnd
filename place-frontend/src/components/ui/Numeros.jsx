import { Link } from "react-router-dom";
import { cn } from "@/lib/cn";

/**
 * Os números da tela numa faixa só, para a lista aparecer logo.
 * itens: { rotulo, valor, detalhe?, destaque?, cor?, to?, onClick?, ativo? }
 */
export function Numeros({ itens, rotulo = "Números", className = "" }) {
  return (
    <section aria-label={rotulo} className={cn("pb-numeros overflow-hidden rounded-2xl border border-line bg-card", className)}>
      {itens.map((n) => {
        const miolo = (
          <>
            <span className="flex items-center gap-1.5 text-xs font-normal leading-tight text-ink-2">
              {n.cor && <span className="size-2 shrink-0 rounded-full" style={{ background: n.cor }} aria-hidden="true" />}
              {n.rotulo}
            </span>
            <strong className={cn("mt-1 block whitespace-nowrap text-xl font-bold leading-tight tracking-tight tabular-nums sm:text-2xl", n.destaque && "text-gold")}>{n.valor}</strong>
            {n.detalhe && <small className="mt-0.5 block text-xs text-ink-2">{n.detalhe}</small>}
          </>
        );
        const classe = cn("pb-numero min-w-0 px-4 py-3 text-left sm:px-5 sm:py-4", n.ativo && "bg-gold/10", (n.to || n.onClick) && "transition-colors hover:bg-white/[0.04]");
        if (n.to) return <Link key={n.rotulo} to={n.to} className={classe}>{miolo}</Link>;
        if (n.onClick) return <button key={n.rotulo} type="button" onClick={n.onClick} aria-pressed={Boolean(n.ativo)} className={classe}>{miolo}</button>;
        return <div key={n.rotulo} className={classe}>{miolo}</div>;
      })}
    </section>
  );
}
