import { useState } from "react";
import { CAMPO } from "@/components/admin/equipe/ui";
import { dataBR } from "@/lib/simulador/texto";

const mascara = (d) => [d.slice(0, 2), d.slice(2, 4), d.slice(4, 8)].filter(Boolean).join("/");

/** "31/02/1990" não existe: devolve "" enquanto a data não estiver completa e certa. */
function paraISO(digitos) {
  if (digitos.length !== 8) return "";
  const iso = `${digitos.slice(4)}-${digitos.slice(2, 4)}-${digitos.slice(0, 2)}`;
  const data = new Date(`${iso}T12:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().startsWith(iso) ? iso : "";
}

/** Data digitada em dia/mês/ano, com teclado de números no celular. Devolve AAAA-MM-DD, ou "" se incompleta. */
export function CampoData({ valor, onChange, className = "border-line focus:border-gold", ...props }) {
  const [texto, setTexto] = useState(valor ? dataBR(valor) : "");
  return (
    <input
      inputMode="numeric"
      autoComplete="off"
      placeholder="dd/mm/aaaa"
      value={texto}
      onChange={(e) => {
        const digitos = e.target.value.replace(/\D/g, "").slice(0, 8);
        setTexto(mascara(digitos));
        onChange(paraISO(digitos));
      }}
      className={`${CAMPO} tabular-nums ${className}`}
      {...props}
    />
  );
}
