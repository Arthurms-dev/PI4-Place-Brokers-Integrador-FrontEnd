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
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      <span aria-label={`Tempo para aceitar: ${texto}`} className={`text-4xl font-bold tabular-nums tracking-tight ${esgotado ? "text-[#ff9d94]" : "text-gold"}`}>{texto}</span>
      <p className="min-w-52 flex-1 text-[15px] text-ink-2">
        {esgotado ? "O prazo acabou: aceite agora, antes que o lead passe para o próximo." : "Aceite para ver nome e telefone do cliente."}
      </p>
      <button type="button" onClick={confirmar} disabled={enviando}
        className="inline-flex h-13 items-center justify-center gap-2.5 rounded-2xl bg-gold-gradient px-6 text-base font-bold text-[#1a1408] transition hover:brightness-110 disabled:opacity-60 max-sm:w-full">
        <Icon name="userPlus" className="size-5" /> {enviando ? "Aceitando..." : "Aceitar lead"}
      </button>
      {erro && <p role="alert" className="w-full text-[15px] text-[#ff9d94]">{erro}</p>}
    </div>
  );
}
