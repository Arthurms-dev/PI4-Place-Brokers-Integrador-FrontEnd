import { describe, expect, it } from "vitest";
import { resumirSerie } from "./ResumoOperacional";

describe("tendência do Início", () => {
  it("junta 90 dias em 15 pontos sem perder nenhum valor", () => {
    const serie = resumirSerie(Array.from({ length: 90 }, () => ({ value: 2 })));
    expect(serie).toHaveLength(15);
    expect(serie.reduce((a, b) => a + b, 0)).toBe(180);
  });

  it("período curto ou vazio não quebra", () => {
    expect(resumirSerie([{ value: 3 }, { value: null }])).toEqual([3, 0]);
    expect(resumirSerie([])).toEqual([]);
  });
});
