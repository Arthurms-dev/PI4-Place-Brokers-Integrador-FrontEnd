import { useState } from "react";
import { avisarResposta } from "@/lib/contatoPendente";
import { EXPLICACAO_SAIDA, MOTIVOS_SAIDA } from "@/lib/saidaLead";
import { encerrarLead } from "@/services/meusLeads";

/** O corretor encerra o lead com motivo, e o gerente é avisado. Usado na ficha do lead e na pergunta "Como foi?". */
export function EncerrarLead({ leadId, onFeito }) {
  const [motivo, setMotivo] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  async function confirmar() {
    setSalvando(true);
    setErro("");
    try {
      const lead = await encerrarLead(leadId, motivo);
      avisarResposta(leadId);
      onFeito(lead);
    } catch (e) {
      setErro(e.message);
      setSalvando(false);
    }
  }

  return (
    <div className="space-y-3">
      <div role="group" aria-label="Motivo" className="grid gap-2">
        {Object.entries(MOTIVOS_SAIDA).map(([k, rotulo]) => (
          <button key={k} type="button" onClick={() => setMotivo(k)} aria-pressed={motivo === k}
            className={`min-h-12 rounded-xl border px-4 py-2 text-left text-sm font-medium transition-colors ${motivo === k ? "border-gold bg-gold/15 text-gold" : "border-line text-ink-2 hover:border-gold/60 hover:text-ink"}`}>
            {rotulo}
            {EXPLICACAO_SAIDA[k] && <span className="block font-normal text-ink-2">{EXPLICACAO_SAIDA[k]}</span>}
          </button>
        ))}
      </div>
      <p className="text-sm text-ink-2">O lead sai da sua lista e o seu gerente é avisado. Para reabrir, só com ele.</p>
      {erro && <p role="alert" className="text-sm text-danger">{erro}</p>}
      <button type="button" disabled={!motivo || salvando} onClick={confirmar}
        className="h-12 w-full rounded-xl bg-gold-gradient text-sm font-semibold text-[#1a1408] transition hover:brightness-110 disabled:opacity-50">
        {salvando ? "Encerrando..." : "Encerrar lead"}
      </button>
    </div>
  );
}
