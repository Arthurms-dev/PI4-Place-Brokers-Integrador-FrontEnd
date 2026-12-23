import { expect, it } from "vitest";
import { avaliarMorarBem, entradaANegociar } from "./morarBem";

const CASO = { cidade: "Recife", renda: 3100, valorImovel: 220000, temOutroImovel: false, data: "2026-12-23" };

it("tira R$ 20 mil da entrada de quem atende", () => {
  const m = avaliarMorarBem(CASO);
  expect(m).toEqual({ atende: true, motivo: null, valor: 20000 });
  expect(entradaANegociar(37127, m.valor)).toBe(17127);
  expect(entradaANegociar(15000, m.valor)).toBe(0);
});

it.each([
  ["renda", { renda: 3243 }],
  ["teto", { valorImovel: 270001 }],
  ["teto", { cidade: "Garanhuns", valorImovel: 240001 }],
  ["outro_imovel", { temOutroImovel: true }],
  ["cidade", { cidade: "Natal" }],
])("não atende por %s", (motivo, mudanca) => {
  expect(avaliarMorarBem({ ...CASO, ...mudanca })).toEqual({ atende: false, motivo, valor: 0 });
});
