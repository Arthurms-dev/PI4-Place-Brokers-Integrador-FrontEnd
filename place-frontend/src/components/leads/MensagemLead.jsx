import { useState } from "react";
import { Icon } from "@/components/ui/Icon";

/** Mensagem do lead no cartão: respeita as quebras de linha e, se for longa, mostra 2 linhas até o corretor tocar. */
export function MensagemLead({ texto }) {
  const [aberta, setAberta] = useState(false);
  const longa = texto.length > 90 || texto.includes("\n");
  const caixa = "w-full rounded-2xl bg-card-2 px-4 py-3 text-left text-[15px] text-ink-2";

  if (!longa) return <p className={`${caixa} whitespace-pre-line`}>{texto}</p>;
  return (
    <button type="button" onClick={() => setAberta((v) => !v)} aria-expanded={aberta}
      className={`${caixa} flex items-start gap-2 transition-colors hover:text-ink`}>
      <span className={`min-w-0 flex-1 whitespace-pre-line ${aberta ? "" : "line-clamp-2"}`}>{texto}</span>
      <Icon name="chevronDown" className={`mt-0.5 size-4 shrink-0 text-gold transition-transform ${aberta ? "rotate-180" : ""}`} />
      <span className="sr-only">{aberta ? "Mostrar menos" : "Ver a mensagem inteira"}</span>
    </button>
  );
}
