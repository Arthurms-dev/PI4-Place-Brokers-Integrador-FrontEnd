// Textos e formatos usados na tela e no PDF do simulador.

export const AVISO = "Simulação estimada. O valor final depende da análise da Caixa.";
export const AVISO_MORAR_BEM = "Sujeito à aprovação da Cehab e a empreendimento habilitado no programa.";

/** R$ 1.234,56 */
export const reais = (n) => Number(n).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const porcento = (n) => `${Number(n).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
export const dataBR = (iso) => iso.split("-").reverse().join("/");

/** 420 → "35 anos"; 300 → "25 anos"; 250 → "20 anos e 10 meses" */
export function prazoEmAnos(meses) {
  const anos = Math.floor(meses / 12);
  const resto = meses % 12;
  const partes = [];
  if (anos) partes.push(`${anos} ${anos === 1 ? "ano" : "anos"}`);
  if (resto) partes.push(`${resto} ${resto === 1 ? "mês" : "meses"}`);
  return partes.join(" e ");
}

/** Por que não deu para simular e o que fazer. */
export function explicar({ motivo, teto }) {
  return {
    cidade: "Escolha uma cidade de Pernambuco.",
    valores: "Informe o valor do imóvel e a renda.",
    renda: "A renda passa de R$ 13.000, o limite do Minha Casa, Minha Vida. Esse cliente precisa de outra linha de crédito.",
    teto: `O imóvel passa do teto de ${reais(teto)} para essa renda e cidade. Tente um imóvel até esse valor.`,
    outro_imovel: "Quem já tem imóvel na cidade não entra no Minha Casa, Minha Vida.",
    outro_financiamento: "Quem já tem financiamento habitacional ativo não entra no Minha Casa, Minha Vida.",
    idade: "A idade não permite financiar: o comprador precisa ter 18 anos ou mais, e idade e prazo somados vão até 80 anos e 6 meses.",
    sem_financiamento: "Com esses valores não sobra nada para financiar. Diminua a entrada ou aumente a parcela máxima.",
  }[motivo];
}

/** R$ 1.235 */
export const reaisInteiros = (n) => Number(n).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

/** Quem paga cada parte do imóvel, de baixo para cima no prédio. O Morar Bem e o FGTS do cliente saem da entrada. */
export function composicao(r, morarBem = 0, fgts = 0) {
  const doEstado = Math.min(morarBem, r.entrada);
  const doFgts = Math.min(fgts, r.entrada - doEstado);
  return [
    { id: "financiamento", rotulo: "Financiamento", valor: r.financiamento, cor: "#e9ad5a" },
    { id: "entrada", rotulo: doEstado || doFgts ? "Entrada a negociar" : "Entrada", valor: r.entrada - doEstado - doFgts, cor: "#3f8fe0" },
    { id: "fgts", rotulo: "FGTS do cliente", valor: doFgts, cor: "#8b7ff0" },
    { id: "morar_bem", rotulo: "Morar Bem", valor: doEstado, cor: "#e6ecf7" },
    { id: "subsidio", rotulo: "Subsídio do FGTS", valor: r.subsidio, cor: "#25b37c" },
  ].filter((p) => p.valor > 0);
}
