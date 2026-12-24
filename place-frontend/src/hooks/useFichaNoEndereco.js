import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

/** Ficha aberta fica no endereço (?lead=...): dá para abrir pela busca do topo, e o Voltar do celular fecha. */
export function useFichaNoEndereco(itens, chave = "lead") {
  const [params, setParams] = useSearchParams();
  const id = params.get(chave);
  const mudar = useCallback((valor, opcoes) => setParams((p) => {
    const novo = new URLSearchParams(p);
    if (valor == null) novo.delete(chave);
    else novo.set(chave, valor);
    return novo;
  }, opcoes), [setParams, chave]);
  return {
    aberto: id ? itens.find((i) => String(i.id) === id) ?? null : null,
    abrir: useCallback((item) => mudar(item.id), [mudar]),
    fechar: useCallback(() => mudar(null, { replace: true }), [mudar]),
  };
}
