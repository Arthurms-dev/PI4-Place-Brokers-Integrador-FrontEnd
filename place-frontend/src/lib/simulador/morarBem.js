// Morar Bem PE - Entrada Garantida: subsídio do Estado para a entrada.
// Fica fora da conta da Caixa e entra depois, na negociação. Quem aprova é a Cehab.
import { hojeISO } from "./calculo";
import { buscarMunicipio } from "./municipiosPE";
import { regrasEm } from "./regras";

function tetoMorarBem(municipio, regra) {
  if (municipio.nome === "Recife") return regra.tetoCapital;
  if (municipio.regiaoMetropolitana) return regra.tetoRegiaoMetropolitana;
  if (municipio.porte <= 2) return regra.teto300mil;
  return municipio.porte === 3 ? regra.teto100mil : regra.tetoDemais;
}

/** @returns {{ atende: boolean, motivo: null|"cidade"|"renda"|"teto"|"outro_imovel", valor: number }} */
export function avaliarMorarBem({ cidade, renda, valorImovel, temOutroImovel, data = hojeISO() }) {
  const regra = regrasEm(data).morarBem;
  const municipio = buscarMunicipio(cidade);
  let motivo = null;
  if (!municipio) motivo = "cidade";
  else if (renda > regra.rendaAte) motivo = "renda";
  else if (valorImovel > tetoMorarBem(municipio, regra)) motivo = "teto";
  else if (temOutroImovel) motivo = "outro_imovel";
  return { atende: !motivo, motivo, valor: motivo ? 0 : regra.valor };
}

/** Entrada que sobra para negociar depois do Morar Bem. */
export const entradaANegociar = (entrada, valor) => Math.max(0, Math.round((entrada - valor) * 100) / 100);
