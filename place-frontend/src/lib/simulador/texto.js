// Textos e formatos usados na tela e no PDF do simulador.

export const avisoDaLinha = (linha) => `Simulação estimada. O valor final depende da análise ${linha === "sbpe" ? "do banco" : "da Caixa"}.`;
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

export const LINHAS = [
  { id: "mcmv", nome: "Minha Casa, Minha Vida" },
  { id: "pro_cotista", nome: "Pró-Cotista" },
  { id: "sbpe", nome: "SBPE" },
];
export const nomeDaLinha = (id) => LINHAS.find((l) => l.id === id).nome;
export const AVISO_PRO_COTISTA = "Na assinatura, um dos compradores precisa ter contrato de trabalho ativo com FGTS, ou saldo no FGTS de pelo menos 10% do valor do imóvel.";
export const AVISO_SBPE = "Taxa, seguro e entrada mudam de banco para banco. A conta usa os da Caixa, sem desconto de relacionamento.";

/** Por que o cliente não entra na linha, em poucas palavras. */
export function porQueNao({ motivo, teto }) {
  return {
    renda: "Renda acima de R$\u00a013.000",
    teto: `Imóvel acima de ${reaisInteiros(teto ?? 0)}`,
    outro_imovel: "Já tem imóvel na cidade",
    outro_financiamento: "Já tem financiamento ativo",
    cotista: "Precisa de 3 anos de FGTS",
  }[motivo] ?? "Não cabe com estes ajustes";
}

/** O que conferir nas regras antes de passar o valor ao cliente. */
export function avisosDasRegras(r, cidade) {
  return [
    !r.regrasConferidas && "As taxas e os tetos deste simulador precisam de uma nova conferência. Confira na Caixa antes de passar valores ao cliente.",
    r.subsidioSemNorma && "Os juros e os tetos já são os de 2027. O subsídio ainda segue a conta de 2026, até o governo publicar a nova. Confira na Caixa antes de prometer esse valor.",
    r.tetoSemNorma && `O teto do imóvel em ${cidade} ainda é o de 2026.`,
  ].filter(Boolean);
}

/** Por que não deu para simular em nenhuma linha e o que fazer. */
export function explicar({ motivo, teto }) {
  return {
    cidade: "Escolha uma cidade de Pernambuco.",
    valores: "Informe o valor do imóvel e a renda.",
    teto: `O imóvel passa de ${reais(teto)}, o maior valor das linhas deste simulador.`,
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
