// Regras e taxas do simulador de financiamento. É o ÚNICO lugar com número de regra: para atualizar, mexa só aqui.
// Mudança com data marcada: copie o bloco vigente, ajuste e dê o `inicio` novo. O antigo continua valendo até lá.
//
// Fontes
// [1] Ministério das Cidades, "Minha Casa, Minha Vida - Linha Financiada", atualizada em 28/10/2026.
// [2] Instrução Normativa nº 48/2022, compilada em 09/04/2026 (arts. 34, 38, 51 a 54).
// [3] Caixa, tabela de municípios com vigência em 01/01/2026 (ver municipiosPE.js).
// [4] Simulações da Caixa de 23/12/2026 com dados de teste: seguros, tarifas, cota e arredondamentos.
// [5] Caixa, perguntas frequentes do crédito imobiliário: idade + prazo até 80 anos e 6 meses (a última parcela vence até essa data).
// [6] Cehab, "Morar Bem - Entrada Garantida", consultada em 23/12/2026.

const VIGENCIAS = [
  {
    inicio: "2026-04-22",
    // O Conselho do FGTS aprovou em 17/12/2026 juros e tetos novos para 2027. Falta a norma com a data de início.
    conferidoAte: "2026-12-31",

    // [1] Juros nominais ao ano no Norte/Nordeste. Cotista = 3 anos ou mais de FGTS.
    juros: [
      { rendaAte: 2160, cotista: 4.0, naoCotista: 4.5 },
      { rendaAte: 2850, cotista: 4.25, naoCotista: 4.75 },
      { rendaAte: 3200, cotista: 4.5, naoCotista: 5.0 },
      { rendaAte: 3500, cotista: 4.75, naoCotista: 5.25 },
      { rendaAte: 4000, cotista: 5.5, naoCotista: 6.0 },
      { rendaAte: 5000, cotista: 6.5, naoCotista: 7.0 },
      { rendaAte: 9600, cotista: 7.66, naoCotista: 8.16 },
      { rendaAte: 13000, cotista: 10.0, naoCotista: 10.0 },
    ],

    // [1] Até R$ 5.000 de renda, o teto do imóvel é o do município.
    tetoImovel: { rendaDoMunicipioAte: 5000, faixas: [{ rendaAte: 9600, teto: 400000 }, { rendaAte: 13000, teto: 600000 }] },

    cota: 0.8, // [4] A norma [2] admite até 90% no SAC; a simulação da Caixa mostrou 80% nos dois sistemas.
    prazoMaximo: 420, // [1]
    idadeMaisPrazoMeses: 80 * 12 + 6, // [5]
    comprometimento: 0.3, // [4] vale para a 1ª parcela com o seguro mais caro
    taxaAdministracao: 25, // [4]
    rendaSemTaxaAdministracao: 2850, // [2] art. 52, II
    tarifaAvaliacao: 0.015, // [4] sobre o valor financiado; entra só no CET
    descontoCeshMensal: 0.008005, // [4] deduzido: com ele, o CESH das dez simulações bate

    // [2] arts. 53 e 54
    subsidio: {
      descontoMax: 50000, descontoMin: 1900, rendaMax: 1750, rendaMin: 3700,
      fatorUF: -5.31, // Pernambuco
      limiteImovel: 0.675, // parte do teto do município
      pesoMaximo: 10,
      parcelaDaRenda: 0.25, meses: 420,
      fatorRecorte: {
        A: [1.2, 1.15, 1.1, 1.05], B: [1.2, 1.1, 1.05, 1.0], C: [1.1, 1.1, 1.05, 0.9], D: [null, 1.05, 1.0, 0.85],
      },
      teto: 55000, minimo: 1500, rendaAte: 4000,
      unipessoal: 0.3, usado: 0.5, // sobra 30% e 50% do valor
    },

    // [4] % ao mês. MIP (morte e invalidez) sobre o saldo, pela idade no vencimento; DFI (danos ao imóvel) sobre o valor do imóvel.
    seguros: [
      {
        id: "a", rotulo: "Seguro A", dfi: 0.0071,
        mip: [
          [25, 0.0082], [30, 0.0085], [35, 0.0108], [40, 0.0144], [45, 0.0244], [50, 0.0359], [55, 0.0645], [60, 0.0764],
          [65, 0.1296], [70, 0.2005], [75, 0.3729], [80, 0.4566],
        ],
      },
      {
        id: "b", rotulo: "Seguro B", dfi: 0.0135,
        mip: [
          [25, 0.00819], [30, 0.0085], [35, 0.0108], [40, 0.0144], [45, 0.0244], [50, 0.0359], [55, 0.0645], [60, 0.0764],
          [65, 0.1296], [70, 0.2005], [75, 0.3729], [80, 0.4566],
        ],
      },
      {
        id: "c", rotulo: "Seguro C", dfi: 0.00889,
        mip: [
          [25, 0.01037], [30, 0.01039], [35, 0.01206], [40, 0.01695], [45, 0.02589], [50, 0.03651], [55, 0.06624], [60, 0.07745],
          [65, 0.13721], [70, 0.21778], [75, 0.39351], [80, 0.55776],
        ],
      },
    ],

    // [6] Subsídio estadual para a entrada. Não faz parte da conta da Caixa.
    morarBem: {
      valor: 20000,
      rendaAte: 3242, // dois salários mínimos de 2026
      tetoCapital: 270000, tetoRegiaoMetropolitana: 255000, teto300mil: 255000, teto100mil: 240000, tetoDemais: 210000,
    },
  },
];

/** Regras que valem na data (AAAA-MM-DD). */
export function regrasEm(data) {
  return VIGENCIAS.findLast((r) => r.inicio <= data) ?? VIGENCIAS[0];
}
