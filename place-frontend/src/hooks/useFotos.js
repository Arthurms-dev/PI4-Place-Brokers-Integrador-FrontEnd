import { useMemo } from "react";
import { useAsyncData } from "@/hooks/useAsyncData";
import { listarEmpreendimentos } from "@/services/empreendimentos";

/** Capa do empreendimento de um lead ou compromisso (a API manda só id e nome). */
export function useFotos() {
  const { data } = useAsyncData(listarEmpreendimentos);
  const fotos = useMemo(() => new Map((data ?? []).map((e) => [String(e.id), e.capa_miniatura_url || e.capa_url])), [data]);
  return (empreendimento) => fotos.get(String(empreendimento?.id));
}
