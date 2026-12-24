import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "./Icon";

/** Foto pequena do imóvel nas listas. Sem foto (ou se ela falhar), mostra o ícone no mesmo espaço. */
export function FotoImovel({ src, className = "size-16" }) {
  const [falhou, setFalhou] = useState(false);
  useEffect(() => setFalhou(false), [src]);
  return (
    <span className={cn("grid shrink-0 place-items-center overflow-hidden rounded-xl bg-white/5 text-ink-3", className)}>
      {src && !falhou
        ? <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFalhou(true)} className="size-full object-cover" />
        : <Icon name="building" className="size-5" />}
    </span>
  );
}
