import { FotoImovel } from "@/components/ui/FotoImovel";
import { Icon } from "@/components/ui/Icon";
import { useContatoLead } from "@/components/leads/AtendimentoLead";
import { cn } from "@/lib/cn";
import { linkLigar, linkWhatsApp } from "@/lib/atendimento";
import { interesseDoLead } from "@/lib/precoCatalogo";

function Cartao({ lead, situacao, foto, onAbrir, onIniciarAtendimento }) {
  const registrarContato = useContatoLead(lead, onIniciarAtendimento);
  const botao = "grid h-9 flex-1 place-items-center rounded-lg transition hover:brightness-110";
  return (
    <li className="group relative rounded-xl border border-line bg-card p-3 transition-colors hover:border-gold/60">
      <div className="flex items-center gap-2.5">
        <FotoImovel src={foto} className="hidden size-10 rounded-lg min-[1400px]:block" />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold leading-snug">
            <button type="button" onClick={onAbrir} className="block w-full truncate text-left after:absolute after:inset-0 after:rounded-xl group-hover:text-gold">{lead.nome}</button>
          </h3>
          <p className="truncate text-xs text-ink-2">{interesseDoLead(lead)}</p>
        </div>
      </div>
      <p className={cn("mt-2 text-xs font-semibold leading-snug", situacao.urgente ? "text-[#ff8a80]" : situacao.grupo === "marcados" ? "text-gold" : "text-ink-2")}>{situacao.texto.replace("Esperando contato", "Esperando")}</p>
      {lead.telefone && (
        <div className="relative z-[1] mt-2.5 flex gap-2">
          <a href={linkWhatsApp(lead.telefone)} target="_blank" rel="noreferrer" onClick={() => registrarContato("whatsapp")} aria-label={`WhatsApp de ${lead.nome}`} title="WhatsApp" className={cn(botao, "bg-ok/15 text-ok")}>
            <Icon name="messageCircle" className="size-4" />
          </a>
          <a href={linkLigar(lead.telefone)} onClick={() => registrarContato("ligacao")} aria-label={`Ligar para ${lead.nome}`} title="Ligar" className={cn(botao, "border border-line text-ink-2 hover:border-gold hover:text-ink")}>
            <Icon name="phone" className="size-4" />
          </a>
        </div>
      )}
    </li>
  );
}

/** Leads em aberto por etapa, só no computador. O lead muda de coluna quando o corretor diz como foi a conversa. */
export function QuadroLeads({ colunas, fotoDe, onAbrir, onIniciarAtendimento }) {
  return (
    <div className="grid grid-cols-5 items-start gap-3">
      {colunas.map((c) => (
        <section key={c.id} aria-label={c.titulo} className="min-w-0 rounded-2xl border border-line-soft bg-white/[0.025] p-2.5">
          <header className="px-1 pb-2.5 pt-1">
            <h2 className="flex items-baseline justify-between gap-2 text-sm font-bold"><span className="truncate">{c.titulo}</span> <span className="font-semibold text-ink-3">{c.itens.length}</span></h2>
            <p className="truncate text-xs text-ink-3">{c.passo}</p>
          </header>
          {c.itens.length ? (
            <ul className="space-y-2">
              {c.itens.map(({ lead, situacao }) => (
                <Cartao key={lead.id} lead={lead} situacao={situacao} foto={fotoDe(lead.empreendimento)} onAbrir={() => onAbrir(lead)} onIniciarAtendimento={onIniciarAtendimento} />
              ))}
            </ul>
          ) : <p className="rounded-xl border border-dashed border-line py-5 text-center text-xs text-ink-3">Nenhum lead</p>}
        </section>
      ))}
    </div>
  );
}
