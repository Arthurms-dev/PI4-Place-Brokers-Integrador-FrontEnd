import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { tempoParaAceite } from "@/lib/aceite";
import { aceitarLead } from "@/services/meusLeads";

/**
 * Lead da roleta esperando aceite: contagem do prazo e botão Aceitar.
 * O contato do cliente só aparece depois do aceite (a API não manda antes).
 */
export function AceiteLead({ lead, onAceito, onPerdido, aceitar = aceitarLead }) {
  const [agora, setAgora] = useState(() => Date.now());
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const { texto, esgotado } = tempoParaAceite(lead.aceiteAte, agora);

  async function confirmar() {
    setEnviando(true);
    setErro("");
    try {
      onAceito(await aceitar(lead.id));
    } catch (e) {
      if (e.status === 409) onPerdido?.(lead, e.message);
      else setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-gold/40 bg-gold/10 p-3.5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] text-ink-2">
          {esgotado ? "O prazo acabou: aceite agora, antes que o lead passe para o próximo." : "Aceite para ver nome e telefone do cliente."}
        </p>
        <span aria-label={`Tempo para aceitar: ${texto}`} className={`shrink-0 rounded-full px-2.5 py-1 text-[13px] font-semibold tabular-nums ${esgotado ? "bg-danger/15 text-danger" : "bg-gold/20 text-gold"}`}>
          {texto}
        </span>
      </div>
      <button type="button" onClick={confirmar} disabled={enviando}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gold-gradient px-5 text-sm font-semibold text-[#1a1408] transition hover:brightness-110 disabled:opacity-60">
        <Icon name="userPlus" className="size-4.5" /> {enviando ? "Aceitando..." : "Aceitar lead"}
      </button>
      {erro && <p role="alert" className="text-[13px] text-danger">{erro}</p>}
    </div>
  );
}
