import { useState } from "react";
import { useSearchParams } from "react-router-dom";

/**
 * Lista com ficha ao lado: no computador há sempre uma ficha aberta; no celular, só depois do toque.
 * O item escolhido fica no endereço (?lead=), então o botão Voltar do celular fecha a ficha.
 */
export function useFichaAberta(itens, chave = "lead") {
  const [params, setParams] = useSearchParams();
  const [ultimo, setUltimo] = useState(null);
  const escolhido = itens.find((i) => i.id === params.get(chave));
  const ativo = escolhido ?? itens.find((i) => i.id === ultimo) ?? itens[0];
  if (ativo && ativo.id !== ultimo) setUltimo(ativo.id); // não troca de ficha quando a ordem da lista muda

  return {
    ativo,
    noCelular: Boolean(escolhido),
    abrir: (item) => {
      setParams({ [chave]: item.id }, { replace: Boolean(escolhido) });
      if (!escolhido) window.scrollTo(0, 0);
    },
    fechar: () => setParams({}, { replace: true }),
  };
}
