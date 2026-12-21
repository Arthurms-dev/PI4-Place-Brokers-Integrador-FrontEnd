import { describe, expect, it } from "vitest";
import { brlCurto, comparar, minutos, percentual } from "./desempenho";

describe("painel de desempenho: formatação", () => {
  it("compara quantidades em % e taxas em pontos percentuais", () => {
    expect(comparar(150, 100)).toEqual({ valor: 50, unidade: "%", melhorou: true });
    expect(comparar(40, 50, { taxa: true })).toEqual({ valor: -10, unidade: "p.p.", melhorou: false });
    expect(comparar(5, 0)).toBeNull();
    expect(comparar(null, 3)).toBeNull();
  });

  it("tempo até o aceite: cair é melhorar", () => {
    expect(comparar(4, 8, { menorMelhor: true })).toMatchObject({ valor: -50, melhorou: true });
    expect(comparar(8, 8, { menorMelhor: true })).toMatchObject({ valor: 0, melhorou: null });
  });

  it("valores curtos", () => {
    expect(brlCurto(1_250_000)).toBe("R$ 1,3 mi");
    expect(brlCurto(850_000)).toBe("R$ 850 mil");
    expect(minutos(null)).toBe("—");
    expect(minutos(7)).toBe("7 min");
    expect(minutos(75)).toBe("1 h 15");
    expect(percentual(33.3)).toBe("33,3%");
  });
});
