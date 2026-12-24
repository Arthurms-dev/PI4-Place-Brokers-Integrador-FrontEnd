import { FotoImovel } from "@/components/ui/FotoImovel";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { linkLigar, linkWhatsApp } from "@/lib/atendimento";

const TOM = { urgente: "text-[#ff8a80]", aviso: "text-gold", ok: "text-ok", neutro: "text-ink-2" };

/** Botões de falar com o cliente: os dois que o corretor mais usa. */
export function BotoesDeContato({ nome, telefone, onContato, className = "" }) {
  const botao = "inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition hover:brightness-110";
  return (
    <div className={cn("flex gap-2", className)}>
      <a href={linkWhatsApp(telefone)} target="_blank" rel="noreferrer" onClick={() => onContato?.("whatsapp")} aria-label={`WhatsApp de ${nome}`} className={`${botao} bg-[#25D366] text-[#06210f]`}>
        <Icon name="messageCircle" className="size-4.5" /> WhatsApp
      </a>
      <a href={linkLigar(telefone)} onClick={() => onContato?.("ligacao")} aria-label={`Ligar para ${nome}`} className={`${botao} border border-line bg-white/[0.04] text-ink hover:border-gold`}>
        <Icon name="phone" className="size-4.5" /> Ligar
      </a>
    </div>
  );
}

/**
 * Um lead na lista: foto do imóvel, nome, situação e os dois botões de contato.
 * O cartão inteiro abre a ficha, onde fica o resto.
 */
export function CartaoLead({ id, foto, nome, imovel, situacao, tom = "neutro", nota, telefone, onAbrir, onContato, children }) {
  return (
    <li data-lead={id} className="group relative flex min-w-0 flex-col gap-3.5 rounded-2xl border border-line bg-card p-3.5 transition-colors sm:p-4">
      <div className="flex min-w-0 items-center gap-3.5">
        <FotoImovel src={foto} className="size-[4.75rem]" />
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-bold leading-snug tracking-tight">
            {/* O link estica por cima do cartão todo; os botões de contato ficam na frente dele. */}
            <button type="button" onClick={onAbrir} className="block w-full truncate text-left after:absolute after:inset-0 after:rounded-2xl group-hover:text-gold">{nome}</button>
          </h3>
          <p className="truncate text-sm text-ink-2">{imovel}</p>
          <p className={cn("mt-1 line-clamp-2 text-sm font-semibold leading-snug", TOM[tom])}>{situacao}</p>
          {nota && <p className="truncate text-xs text-ink-2">{nota}</p>}
        </div>
        <Icon name="chevronRight" className="size-4 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5" />
      </div>
      {telefone && <BotoesDeContato nome={nome} telefone={telefone} onContato={onContato} className="relative z-[1]" />}
      {children && <div className="relative z-[1]">{children}</div>}
    </li>
  );
}
