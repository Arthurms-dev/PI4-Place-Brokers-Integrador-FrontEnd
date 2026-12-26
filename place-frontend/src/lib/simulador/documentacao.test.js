import { describe, expect, it } from "vitest";
import { construtoraCostumaPagar, custoDaDocumentacao } from "./documentacao";

const CASO = { cidade: "Recife", valorImovel: 220000, financiamento: 176000, linha: "mcmv", primeiraCompra: true };

describe("documentação", () => {
  it("cartório bate com a calculadora do 7º Registro de Imóveis do Recife (compra, financiamento e certidão)", () => {
    expect(Math.abs(custoDaDocumentacao(CASO).cartorio - 5162.77)).toBeLessThan(0.1);
  });

  it("sem ser a primeira compra, o cartório não tem os 50% de desconto", () => {
    const semDesconto = custoDaDocumentacao({ ...CASO, primeiraCompra: false }).cartorio;
    expect(semDesconto - custoDaDocumentacao(CASO).cartorio).toBeCloseTo((1501.5 + 1553.56) * 1.08, 0);
  });

  it.each([
    ["Recife", {}, 3080], // 1% de 176 mil + 3% de 44 mil
    ["Recife", { valorImovel: 1500000, financiamento: 1200000 }, 24268], // passa do limite dos 1%
    ["Jaboatão dos Guararapes", {}, 2640],
    ["São Lourenço da Mata", {}, 1760],
    ["São Lourenço da Mata", { primeiraCompra: false }, 4400],
    ["Caruaru", {}, 0],
    ["Caruaru", { linha: "sbpe" }, 4400],
    ["Igarassu", {}, 1320],
    ["Camaragibe", {}, 1760],
    ["Paulista", {}, 2640],
    ["Olinda", {}, 3520], // acima de R$ 150 mil financiados, 1,5%
    ["Olinda", { financiamento: 140000 }, 3000],
    ["Olinda", { primeiraCompra: false }, 4400],
  ])("ITBI de %s %o: %d", (cidade, mudanca, esperado) => {
    expect(Math.abs(custoDaDocumentacao({ ...CASO, cidade, ...mudanca }).itbi - esperado)).toBeLessThan(1);
  });

  it("avisa quando o ITBI da cidade não foi confirmado na lei", () => {
    expect(custoDaDocumentacao(CASO).itbiConfirmado).toBe(true);
    expect(custoDaDocumentacao({ ...CASO, cidade: "Gravatá" }).itbiConfirmado).toBe(false);
    expect(custoDaDocumentacao({ ...CASO, cidade: "Paulista" }).itbiConfirmado).toBe(false);
    expect(custoDaDocumentacao({ ...CASO, cidade: "Olinda" }).itbiConfirmado).toBe(false);
  });

  it("a construtora só vem marcada no Minha Casa, Minha Vida, fora dos prontos", () => {
    expect(construtoraCostumaPagar("mcmv", { status: "obras" })).toBe(true);
    expect(construtoraCostumaPagar("mcmv", undefined)).toBe(true);
    expect(construtoraCostumaPagar("mcmv", { status: "pronto" })).toBe(false);
    expect(construtoraCostumaPagar("sbpe", { status: "obras" })).toBe(false);
  });
});
