// Custo da documentação de quem compra com financiamento: ITBI da prefeitura e registro em cartório.
//
// ITBI, em %. `financiado`: taxa sobre a parte financiada, até `limite`. `resto`: taxa sobre o que passa.
// Fontes, consultadas em 24/12/2026:
// Recife: Lei 15.563/1991, arts. 52 e 55, com o limite de 2026. Pagando no prazo, os 3% podem cair para 1,8%: aqui vale a taxa cheia.
// Jaboatão: Lei 155/1991, art. 82, com o limite de 2023, o último que achei. São Lourenço da Mata: LC 3/2022, art. 125.
// Caruaru: LC 15/2009, art. 332, e Lei 7.034/2023 (isenção na primeira compra pelo Minha Casa, Minha Vida).
// Igarassu: Lei 2.393/2001, art. 247. Camaragibe: Lei 266/2005, no texto de 2008.
// `confirmar`: o texto da lei que achei é antigo, então a tela pede para conferir na prefeitura.
// Paulista: Lei 3.472/1997, art. 57, no texto de 2004. Olinda: LC 3/1997, art. 105, no texto de 2021: a taxa do financiado sobe acima de
// R$ 150 mil, e os 2% seguem confirmados pela prefeitura (Refis 2026).
const ITBI = {
  Recife: { resto: 3, financiado: 1, limite: 1036600.71 },
  "Jaboatão dos Guararapes": { resto: 2, financiado: 1, limite: 242693.89 },
  "São Lourenço da Mata": { resto: 2, financiado: 0.5, soUnicoImovel: true },
  Caruaru: { resto: 2, financiado: 0.5, soMcmv: true, isentaPrimeiraMcmv: true },
  Igarassu: { resto: 1, financiado: 0.5 },
  Camaragibe: { resto: 2, financiado: 0.5 },
  Paulista: { resto: 2, financiado: 1, confirmar: true },
  Olinda: { resto: 2, financiado: 1, acimaDe: { valor: 150000, taxa: 1.5 }, soUnicoImovel: true, confirmar: true },
};
// Nas outras cidades falta achar a lei: 2% é a taxa mais comum na região.
const ITBI_SEM_LEI = { resto: 2 };

// Cartório: Ato TJPE 1.556/2025 (tabela E, exercício 2026) e taxa TSNR da Lei 11.404/1996.
const REGISTRO = { base: 924.84, aPartirDe: 40000, faixa: 5000, porFaixa: 80.827, minimo: 237.84, maximo: 4723.28, maximoAPartirDe: 278000 };
const TSNR = { faixas: [[100000, 0.2], [300000, 0.25], [Infinity, 0.3]], maximo: 3280.79 };
const FUNDOS_E_ISS = 0.08; // FERM 1%, FUNSEG 2% e ISS 5%
const CERTIDAO = 62.52;

const centavos = (v) => Math.round((v + Number.EPSILON) * 100) / 100;

function itbi({ cidade, valorImovel, financiamento, linha, primeiraCompra }) {
  const regra = ITBI[cidade] ?? ITBI_SEM_LEI;
  if (regra.isentaPrimeiraMcmv && linha === "mcmv" && primeiraCompra) return 0;
  const temReducao = regra.financiado && (!regra.soMcmv || linha === "mcmv") && (!regra.soUnicoImovel || primeiraCompra);
  const reduzido = temReducao ? Math.min(financiamento, regra.limite ?? Infinity) : 0;
  const taxa = financiamento > regra.acimaDe?.valor ? regra.acimaDe.taxa : regra.financiado ?? 0;
  return centavos((reduzido * taxa + (valorImovel - reduzido) * regra.resto) / 100);
}

/** Registro de um ato. `financiado`: a parte do valor que tem os 50% de desconto da primeira compra (Lei 6.015/1973, art. 290). */
function registro(valor, financiado) {
  const { base, aPartirDe, faixa, porFaixa, minimo, maximo, maximoAPartirDe } = REGISTRO;
  const cheio = valor > maximoAPartirDe ? maximo : Math.max(minimo, base + (Math.ceil((valor - aPartirDe) / faixa) - 1) * porFaixa);
  const emolumento = cheio * (1 - financiado / valor / 2);
  const tsnr = Math.min(TSNR.maximo, (valor * TSNR.faixas.find(([ate]) => valor <= ate)[1]) / 100);
  return emolumento * (1 + FUNDOS_E_ISS) + tsnr;
}

/** ITBI e cartório: registro da compra, registro do financiamento e certidão. */
export function custoDaDocumentacao({ cidade, valorImovel, financiamento, linha, primeiraCompra }) {
  const imposto = itbi({ cidade, valorImovel, financiamento, linha, primeiraCompra });
  const comDesconto = primeiraCompra ? financiamento : 0;
  const cartorio = centavos(registro(valorImovel, comDesconto) + registro(financiamento, comDesconto) + CERTIDAO);
  return { itbi: imposto, cartorio, total: centavos(imposto + cartorio), itbiConfirmado: cidade in ITBI && !ITBI[cidade].confirmar };
}

/** Quem costuma pagar: na planta e no Minha Casa, Minha Vida, a construtora; em imóvel pronto e nos outros, o cliente. */
export const construtoraCostumaPagar = (linha, empreendimento) => linha === "mcmv" && empreendimento?.status !== "pronto";
