import { Link } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import { AtendimentoLead } from "@/components/leads/AtendimentoLead";
import { LeadAtividadesToggle } from "@/components/leads/LeadAtividades";
import { MensagemLead } from "@/components/leads/MensagemLead";
import { formatarTelefone } from "@/lib/atendimento";
import { quandoFalado, situacaoDoLead } from "@/lib/filaLeads";
import { interesseDoLead } from "@/lib/precoCatalogo";
import { MOTIVOS_SAIDA } from "@/lib/saidaLead";

const OPCOES = [["novo", "Novo"], ["em_atendimento", "Em atendimento"], ["perdido", "Perdido"]];
const ENCERRADO = { convertido: "Virou cliente", perdido: "Perdido" };
const PASSO = "flex min-h-14 flex-1 items-center gap-3 rounded-2xl bg-card-2 px-4 text-left text-[15px] font-semibold transition-colors hover:text-gold disabled:opacity-60";

/** Tudo de um lead numa tela só: falar com o cliente, próximo passo e histórico. */
export function FichaDoLead({ lead, foto, retorno, agora, agendando, salvando, onVoltar, onAgendar, onStatus, onRetorno }) {
  const aberto = !ENCERRADO[lead.status];
  const situacao = aberto ? situacaoDoLead(lead, retorno, agora) : null;

  return (
    <article aria-label={`Ficha de ${lead.nome}`} className="overflow-hidden rounded-3xl bg-card">
      <header className="relative isolate flex min-h-60 flex-col justify-between p-5 sm:p-7">
        {foto && <img src={foto} alt="" className="absolute inset-0 -z-10 size-full object-cover" />}
        <div className={`absolute -inset-px -z-10 ${foto ? "bg-linear-to-t from-[#0d2040] from-5% via-[#0b1b36]/75 via-45% to-[#081730]/20" : "bg-card-2"}`} />
        <button type="button" onClick={onVoltar} className="inline-flex h-11 items-center gap-2 self-start rounded-full bg-[#081730]/80 pl-3 pr-4 text-[15px] font-semibold text-white lg:hidden">
          <Icon name="chevronLeft" className="size-5" /> Leads
        </button>
        <div className="mt-auto pt-10">
          <p className={`text-[15px] font-semibold ${situacao?.urgente ? "text-[#ff9d94]" : "text-gold"}`}>{situacao?.texto ?? ENCERRADO[lead.status]}</p>
          <h2 className="mt-1 text-[2rem] font-bold leading-[1.1] tracking-tight text-white">{lead.nome}</h2>
          <p className="mt-1.5 text-base text-[#dfe7f4]">{interesseDoLead(lead)}, chegou {quandoFalado(lead.criadoEm, agora)}</p>
        </div>
      </header>

      <div className="space-y-6 p-5 sm:p-7 sm:pt-5">
        {aberto
          ? <AtendimentoLead lead={lead} onIniciarAtendimento={(l) => onStatus(l.id, "em_atendimento")} onRetorno={onRetorno} />
          : lead.telefone && <p className="select-all text-lg font-semibold tabular-nums">{formatarTelefone(lead.telefone)}</p>}

        {lead.vaiAoPainelEm && (
          <p className="border-l-2 border-danger pl-4 text-[15px] text-ink-2">
            <b className="block font-semibold text-ink">Você pode perder este lead {quandoFalado(lead.vaiAoPainelEm, agora)}</b>
            Ele está há mais de 48 horas sem movimentação. Fale com o cliente e registre o atendimento para ficar com ele.
          </p>
        )}
        {lead.atendidoAntes && <p className="text-[15px] text-gold">Este cliente já foi atendido antes. Veja o histórico.</p>}
        {lead.saidaMotivo && <p className="text-[15px] text-ink-2">Saída marcada pelo gerente: {MOTIVOS_SAIDA[lead.saidaMotivo].toLowerCase()}.</p>}

        {lead.mensagem && (
          <section>
            <h3 className="mb-2 text-base font-bold">Mensagem do cliente</h3>
            <MensagemLead texto={lead.mensagem} />
          </section>
        )}

        {aberto && (
          <section>
            <h3 className="mb-2 text-base font-bold">Próximo passo</h3>
            <div className="flex gap-3 max-sm:flex-col">
              <button type="button" onClick={() => onAgendar(lead)} disabled={agendando} className={PASSO}>
                <Icon name="calendar" className="size-5 text-gold" /> {agendando ? "Abrindo agenda..." : "Agendar visita"}
              </button>
              <Link to={`/corretor/simulador${lead.empreendimento?.id ? `?empreendimento=${lead.empreendimento.id}` : ""}`} className={PASSO}>
                <Icon name="calculator" className="size-5 text-gold" /> Simular financiamento
              </Link>
            </div>
          </section>
        )}

        <LeadAtividadesToggle key={lead.id} leadId={lead.id} />

        {(lead.email || (lead.status !== "convertido" && !lead.saidaMotivo)) && (
          <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4 text-[15px] text-ink-2">
            {lead.status !== "convertido" && !lead.saidaMotivo && (
              <label className="flex items-center gap-3">
                Status
                <select value={lead.status} disabled={salvando} onChange={(e) => onStatus(lead.id, e.target.value)} aria-label={`Status de ${lead.nome}`}
                  className="h-11 rounded-xl border border-line bg-card-2 px-3 text-[15px] text-ink outline-none focus:border-gold scheme-dark">
                  {OPCOES.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
                </select>
              </label>
            )}
            {lead.email && <span className="min-w-0 truncate">{lead.email}</span>}
          </footer>
        )}
      </div>
    </article>
  );
}
