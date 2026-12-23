import { Icon } from "@/components/ui/Icon";
import { useContato } from "@/components/leads/AtendimentoLead";
import { linkWhatsApp } from "@/lib/atendimento";
import { interesseDoLead } from "@/lib/precoCatalogo";

function Linha({ lead, situacao, foto, ativo, onAbrir, onIniciarAtendimento }) {
  const registrarContato = useContato(lead, onIniciarAtendimento);
  return (
    <li className={`relative flex items-center gap-3.5 rounded-2xl p-2.5 transition-colors hover:bg-card ${ativo ? "lg:bg-card" : ""}`}>
      {ativo && <span className="absolute inset-y-4 left-0 w-[3px] rounded-full bg-gold max-lg:hidden" aria-hidden="true" />}
      <button type="button" onClick={() => onAbrir(lead)} aria-current={ativo ? "true" : undefined} className="flex min-w-0 flex-1 items-center gap-3.5 rounded-xl text-left">
        {foto
          ? <img src={foto} alt="" loading="lazy" className="size-16 shrink-0 rounded-xl object-cover" />
          : <span className="grid size-16 shrink-0 place-items-center rounded-xl bg-card-2 text-ink-3"><Icon name="building" className="size-6" /></span>}
        <span className="min-w-0 flex-1">
          <b className="block truncate text-base font-semibold">{lead.nome}</b>
          <span className="block truncate text-sm text-ink-2">{interesseDoLead(lead)}</span>
          {situacao && <span className={`block text-sm ${situacao.urgente ? "text-[#ff9d94]" : situacao.grupo === "marcados" ? "text-gold" : "text-ink-3"}`}>{situacao.texto}</span>}
        </span>
      </button>
      {onIniciarAtendimento && lead.status === "novo" && lead.telefone && (
        <a href={linkWhatsApp(lead.telefone)} target="_blank" rel="noreferrer" onClick={() => registrarContato("whatsapp")} aria-label={`WhatsApp de ${lead.nome}`}
          className="grid size-12 shrink-0 place-items-center rounded-full bg-[#25D366] text-[#06210f] transition hover:brightness-110">
          <Icon name="messageCircle" className="size-5" />
        </a>
      )}
    </li>
  );
}

/** Com `onIniciarAtendimento` (só na área do corretor), o lead novo ganha o botão de WhatsApp. */
export function ListaDeLeads({ grupos, fotoDe, ativoId, onAbrir, onIniciarAtendimento }) {
  return (
    <div className="space-y-6">
      {grupos.map((g) => (
        <section key={g.id} aria-label={g.titulo}>
          {g.titulo && <h2 className="mb-1 flex items-baseline gap-2 px-2.5 text-base font-bold">{g.titulo} <span className="text-sm font-medium text-ink-3">{g.itens.length}</span></h2>}
          <ul>
            {g.itens.map(({ lead, situacao }) => (
              <Linha key={lead.id} lead={lead} situacao={situacao} foto={fotoDe(lead.empreendimento)} ativo={lead.id === ativoId} onAbrir={onAbrir} onIniciarAtendimento={onIniciarAtendimento} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
