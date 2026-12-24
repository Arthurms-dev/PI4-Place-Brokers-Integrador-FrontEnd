import { useState } from "react";
import { avisarResposta } from "@/lib/contatoPendente";
import { MOTIVOS_SAIDA } from "@/lib/saidaLead";
import { pedirSaidaLead } from "@/services/meusLeads";

/** O corretor escolhe o motivo e o gerente confirma. Usado na ficha do lead e na pergunta "Como foi?". */
export function PedirSaida({ leadId, onFeito }) {
  const [motivo, setMotivo] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  async function confirmar() {
    setSalvando(true);
    setErro("");
    try {
      const lead = await pedirSaidaLead(leadId, motivo);
      avisarResposta(leadId);
      onFeito(lead);
    } catch (e) {
      setErro(e.message);
      setSalvando(false);
    }
  }

  return (
    <div className="space-y-3">
      <div role="group" aria-label="Motivo da saída" className="grid grid-cols-2 gap-2">
        {Object.entries(MOTIVOS_SAIDA).map(([k, rotulo]) => (
          <button key={k} type="button" onClick={() => setMotivo(k)} aria-pressed={motivo === k}
            className={`h-12 rounded-xl border px-3 text-sm font-medium transition-colors ${motivo === k ? "border-gold bg-gold/15 text-gold" : "border-line text-ink-2 hover:border-gold/60 hover:text-ink"}`}>
            {rotulo}
          </button>
        ))}
      </div>
      <p className="text-sm text-ink-2">O seu gerente confirma. Até lá o lead continua com você, com o prazo correndo.</p>
      {erro && <p role="alert" className="text-sm text-danger">{erro}</p>}
      <button type="button" disabled={!motivo || salvando} onClick={confirmar}
        className="h-12 w-full rounded-xl bg-gold-gradient text-sm font-semibold text-[#1a1408] transition hover:brightness-110 disabled:opacity-50">
        {salvando ? "Enviando..." : "Pedir saída ao gerente"}
      </button>
    </div>
  );
}
