import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useContatoLead } from "@/components/leads/AtendimentoLead";
import { cn } from "@/lib/cn";
import { chegadaDoLead, formatarTelefone, linkLigar, linkWhatsApp, urgencia } from "@/lib/atendimento";
import { interesseDoLead } from "@/lib/precoCatalogo";

const COR = { novos: "bg-[#4b9cf5]", conversa: "bg-gold", interesse: "bg-[#8f7bf0]", documentos: "bg-[#e88a5a]", visita: "bg-ok" };

// Atrasado: novo esperando há mais de 15 minutos, prazo do lead acabando ou retorno que já passou da hora.
const atrasado = ({ lead, situacao }) => (lead.status === "novo" ? urgencia(chegadaDoLead(lead)) === "atrasado" : situacao.urgente);

function Cartao({ lead, situacao, arrastando, onArrastar, onAbrir, onAtualizar, onIniciarAtendimento }) {
  const registrarContato = useContatoLead(lead, onIniciarAtendimento);
  const botao = "grid h-9 place-items-center rounded-lg transition";
  return (
    <li draggable
      onDragStart={(e) => { e.dataTransfer.setData("text/plain", lead.id); e.dataTransfer.effectAllowed = "move"; onArrastar(lead); }}
      onDragEnd={() => onArrastar(null)}
      className={cn("group relative cursor-grab select-none rounded-xl border border-line bg-card p-3 transition hover:border-gold/60 active:cursor-grabbing", arrastando && "opacity-40")}>
      <h3 className="text-[0.9375rem] font-bold leading-snug">
        <button type="button" onClick={onAbrir} className="block w-full cursor-[inherit] truncate text-left after:absolute after:inset-0 after:rounded-xl group-hover:text-gold">{lead.nome}</button>
      </h3>
      <p className="truncate text-xs text-ink-2">{interesseDoLead(lead)}</p>
      {lead.telefone && <p className="mt-1.5 text-sm font-medium tabular-nums">{formatarTelefone(lead.telefone)}</p>}
      <p className={cn("mt-1 text-xs font-semibold leading-snug", atrasado({ lead, situacao }) ? "text-[#ff8a80]" : lead.status === "novo" || situacao.grupo === "marcados" ? "text-gold" : "text-ink-2")}>{situacao.texto.replace("Esperando contato", "Esperando")}</p>
      <div className="relative z-[1] mt-2.5 flex gap-1 min-[1400px]:gap-1.5">
        {lead.telefone && (
          <>
            <a href={linkWhatsApp(lead.telefone)} target="_blank" rel="noreferrer" draggable={false} onClick={() => registrarContato("whatsapp")} aria-label={`WhatsApp de ${lead.nome}`} title="WhatsApp" className={cn(botao, "w-7 min-[1400px]:w-9 bg-ok/15 text-ok hover:brightness-125")}>
              <Icon name="messageCircle" className="size-4" />
            </a>
            <a href={linkLigar(lead.telefone)} draggable={false} onClick={() => registrarContato("ligacao")} aria-label={`Ligar para ${lead.nome}`} title="Ligar" className={cn(botao, "w-7 min-[1400px]:w-9 border border-line text-ink-2 hover:border-gold hover:text-ink")}>
              <Icon name="phone" className="size-4" />
            </a>
          </>
        )}
        <button type="button" onClick={onAtualizar} aria-label={`Atualizar ${lead.nome}`} className={cn(botao, "flex-1 border border-line text-xs font-semibold text-ink-2 hover:border-gold hover:text-gold")}>Atualizar</button>
      </div>
    </li>
  );
}

/**
 * Leads em aberto por etapa, só no computador. O cartão anda para a frente: soltar numa coluna pergunta o que ficou
 * combinado (ou abre a agenda, na coluna Visita), e é a resposta que muda a etapa.
 */
export function QuadroLeads({ colunas, onAbrir, onMover, onAtualizar, onIniciarAtendimento }) {
  const [arrastado, setArrastado] = useState(null);
  const [sobre, setSobre] = useState(null);
  const origem = arrastado ? colunas.findIndex((c) => c.itens.some((i) => i.lead.id === arrastado.id)) : -1;
  return (
    <div className="grid grid-cols-5 items-stretch gap-3">
      {colunas.map((c, i) => {
        const aceita = arrastado && i > origem;
        const atrasados = c.itens.filter(atrasado).length;
        return (
          <section key={c.id} aria-label={c.titulo}
            onDragOver={(e) => { if (aceita) { e.preventDefault(); setSobre(c.id); } }}
            onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setSobre(null); }}
            onDrop={(e) => { e.preventDefault(); setSobre(null); setArrastado(null); if (aceita) onMover(arrastado, c.id); }}
            className={cn("relative min-h-72 min-w-0 overflow-hidden rounded-2xl border p-2.5 transition",
              aceita ? (sobre === c.id ? "border-gold bg-gold/10" : "border-dashed border-gold/50 bg-white/[0.025]") : "border-line-soft bg-white/[0.025]",
              arrastado && !aceita && i !== origem && "opacity-50")}>
            <span className={cn("absolute inset-x-0 top-0 h-[3px]", COR[c.id])} aria-hidden="true" />
            <header className="px-1 pb-2.5 pt-1.5">
              <h2 className="flex items-baseline justify-between gap-2 text-sm font-bold"><span className="truncate">{c.titulo}</span> <span className="font-semibold text-ink-3">{c.itens.length}</span></h2>
              {atrasados
                ? <p className="truncate text-xs font-semibold text-[#ff8a80]">{atrasados} {atrasados === 1 ? "atrasado" : "atrasados"}</p>
                : <p className="truncate text-xs text-ink-3">{c.passo}</p>}
            </header>
            {c.itens.length ? (
              <ul className="space-y-2">
                {c.itens.map(({ lead, situacao }) => (
                  <Cartao key={lead.id} lead={lead} situacao={situacao} arrastando={arrastado?.id === lead.id} onArrastar={setArrastado}
                    onAbrir={() => onAbrir(lead)} onAtualizar={() => onAtualizar(lead)} onIniciarAtendimento={onIniciarAtendimento} />
                ))}
              </ul>
            ) : <p className="py-5 text-center text-xs text-ink-3">Nenhum lead</p>}
          </section>
        );
      })}
    </div>
  );
}
