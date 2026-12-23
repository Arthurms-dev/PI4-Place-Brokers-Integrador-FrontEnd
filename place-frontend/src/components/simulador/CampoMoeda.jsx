import { CAMPO } from "@/components/admin/equipe/ui";
import { reais } from "@/lib/simulador/texto";

/** Campo de dinheiro: digita só números e os centavos entram sozinhos. Vazio devolve null. */
export function CampoMoeda({ valor, onChange, className = "border-line focus:border-gold", ...props }) {
  return (
    <input
      inputMode="numeric"
      autoComplete="off"
      placeholder="R$ 0,00"
      value={valor == null ? "" : reais(valor)}
      onChange={(e) => {
        const digitos = e.target.value.replace(/\D/g, "").slice(0, 11);
        onChange(Number(digitos) ? Number(digitos) / 100 : null);
      }}
      className={`${CAMPO} tabular-nums ${className}`}
      {...props}
    />
  );
}
