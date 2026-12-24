import { CAMPO } from "@/components/admin/equipe/ui";
import { porcento } from "@/lib/simulador/texto";

/** Campo de taxa: digita só números e as duas casas entram sozinhas. Vazio devolve null. */
export function CampoPorcento({ valor, onChange, className = "", ...props }) {
  return (
    <input
      inputMode="numeric"
      autoComplete="off"
      value={valor == null ? "" : porcento(valor)}
      onChange={(e) => {
        const apagou = e.nativeEvent.inputType === "deleteContentBackward";
        const digitos = e.target.value.replace(/\D/g, "");
        // O "%" fica no fim: apagar tira o último número, não o símbolo.
        const n = Number(apagou && !e.target.value.includes("%") ? digitos.slice(0, -1) : digitos.slice(-4)) / 100;
        onChange(n || null);
      }}
      className={`${CAMPO} tabular-nums ${className}`}
      {...props}
    />
  );
}
