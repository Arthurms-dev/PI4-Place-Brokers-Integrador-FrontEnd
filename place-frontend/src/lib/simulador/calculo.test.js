import { describe, expect, it } from "vitest";
import { calcularSubsidio, detalharSeguro, imoveisQueCabem, simular, somarMeses } from "./calculo";
import { CAIXA } from "./caixa.gabarito";
import { buscarMunicipio, MUNICIPIOS_PE } from "./municipiosPE";
import { regrasEm } from "./regras";

const CASO = {
  valorImovel: 220000, cidade: "Recife", renda: 3100, nascimento: "2001-01-10", cotista: true, unipessoal: false, data: "2026-12-23",
};

describe("bate com as simulações da Caixa", () => {
  it.each(CAIXA)("$nome", (caixa) => {
    const { dados, sistema, entrada, financiamento, prazo = 420, subsidio = 6873, juros = 4.5, jurosEfetivos = 4.59 } = caixa;
    const caso = { ...CASO, ...dados, sistema };
    const r = simular({ ...caso, entrada });
    expect(r).toMatchObject({ ok: true, subsidio, prazo, jurosNominais: juros, jurosEfetivos });
    // No limite da renda, o máximo financiado difere do da Caixa em até R$ 1,20 (cerca de 1 centavo na parcela).
    expect(Math.abs(r.financiamento - financiamento)).toBeLessThan(1.2);

    // A tabela é conferida com o mesmo valor financiado da Caixa.
    const regras = regrasEm(CASO.data);
    const { taxaAdministracao } = r.seguros[0].parcelas[0];
    const contrato = { ...caso, financiamento, juros, prazo, taxaAdministracao, subsidio };
    const s = detalharSeguro(regras.seguros.find((x) => x.id === caixa.seguro), contrato, regras);
    expect(s.parcelas).toHaveLength(prazo);
    for (const [numero, prestacao, mip, total, saldo] of caixa.parcelas) {
      expect(s.parcelas[numero - 1]).toMatchObject({ numero, prestacao, mip, total, saldo });
    }
    expect(s).toMatchObject({ ultimaParcela: caixa.ultimaParcela, total: caixa.total, cet: caixa.cet, cesh: caixa.cesh });
    // A 1ª parcela do resumo da Caixa às vezes difere em 1 ou 2 centavos da soma das partes que ela mesma lista.
    expect(Math.abs(s.primeiraParcela - caixa.primeiraParcela)).toBeLessThan(0.021);
  });

  it("sem entrada informada, o SAC para no limite da renda (diferença menor que R$ 1)", () => {
    const r = simular(CASO);
    expect(Math.abs(r.financiamento - 140884.76)).toBeLessThan(1);
  });

  it("sem entrada informada, a Price para na cota de 80%", () => {
    expect(simular({ ...CASO, sistema: "PRICE" })).toMatchObject({ financiamento: 176000, entrada: 37127 });
  });
});

describe("limites", () => {
  it("entrada maior e parcela máxima reduzem o financiamento", () => {
    expect(simular({ ...CASO, entrada: 100000 }).financiamento).toBe(113127);
    const r = simular({ ...CASO, parcelaMaxima: 700 });
    expect(Math.max(...r.seguros.map((s) => s.primeiraParcela))).toBeLessThanOrEqual(700.01);
  });

  it("idade mais prazo não passa de 80 anos e 6 meses", () => {
    expect(simular({ ...CASO, nascimento: "1970-12-23" }).prazoMaximo).toBe(294);
    expect(simular({ ...CASO, nascimento: "1966-01-01" }).prazoMaximo).toBe(234); // igual à Caixa
  });

  it("todo prazo possível tem taxa de seguro até a última parcela", () => {
    for (const nascimento of ["1946-07-24", "1950-02-28", "1990-05-10", "2008-12-23"]) {
      const r = simular({ ...CASO, nascimento });
      expect(r.ok).toBe(true);
      for (const s of r.seguros) expect(s.parcelas).toHaveLength(r.prazo);
    }
  });

  it.each([
    ["cidade", { cidade: "Natal" }],
    ["valores", { renda: 0 }],
    ["renda", { renda: 13001 }],
    ["teto", { valorImovel: 270001 }],
    ["outro_imovel", { temOutroImovel: true }],
    ["outro_financiamento", { temFinanciamento: true }],
    ["idade", { nascimento: "2010-01-01" }],
  ])("não simula: %s", (motivo, mudanca) => {
    expect(simular({ ...CASO, ...mudanca })).toMatchObject({ ok: false, motivo });
  });

  it("avisa quando a data passa da última conferência das regras", () => {
    expect(simular(CASO).regrasConferidas).toBe(true);
    expect(simular({ ...CASO, data: "2027-01-02" }).regrasConferidas).toBe(false);
  });
});

describe("subsídio (IN 48/2022)", () => {
  const regras = regrasEm("2026-12-23");
  const base = { renda: 3100, valorImovel: 220000, municipio: buscarMunicipio("Recife"), juros: 4.5, unipessoal: false, jaTeveSubsidio: false };

  it("cai para 30% com um comprador só, sem dependente, e para 50% no usado", () => {
    expect(calcularSubsidio({ ...base, unipessoal: true }, regras)).toBe(2061);
    expect(calcularSubsidio({ ...base, usado: true }, regras)).toBe(3436);
  });

  it("não passa de R$ 55 mil e não existe acima de R$ 4 mil de renda nem para quem já recebeu", () => {
    expect(calcularSubsidio({ ...base, renda: 1500, juros: 4 }, regras)).toBe(55000);
    expect(calcularSubsidio({ ...base, renda: 4001 }, regras)).toBe(0);
    expect(calcularSubsidio({ ...base, jaTeveSubsidio: true }, regras)).toBe(0);
  });
});

it("somarMeses usa o último dia nos meses curtos", () => {
  expect(somarMeses("2027-01-31", 1)).toBe("2027-02-28");
  expect(somarMeses("2026-12-23", 1)).toBe("2027-01-23");
});

it("tem os 185 municípios de Pernambuco, sem repetir", () => {
  expect(new Set(MUNICIPIOS_PE.map((m) => m.nome)).size).toBe(185);
});

describe("outros imóveis para o mesmo cliente", () => {
  const imovel = (id, preco_min, mais) => ({ id, nome: `Imóvel ${id}`, segmento: "mcmv", cidade: "Recife", preco_min, disponivel: true, ...mais });
  const lista = [
    imovel(1, "240000.00"), imovel(2, "200000.00"), imovel(3, "900000.00"), imovel(4, null), imovel(5, "200000.00", { disponivel: false }),
    imovel(6, "200000.00", { segmento: "alto_padrao" }), imovel(7, "210000.00"), imovel(8, "210000.00", { cidade: "Natal" }),
  ];

  it("mostra só o que cabe, da menor entrada para a maior, sem o imóvel já escolhido", () => {
    expect(imoveisQueCabem({ ...CASO, empreendimentoId: "7" }, lista, "SAC").map((x) => x.empreendimento.id)).toEqual([2, 1]);
  });

  it("dá a mesma entrada e a mesma parcela da simulação completa", () => {
    const [x] = imoveisQueCabem(CASO, [imovel(1, "240000.00")], "PRICE");
    const r = simular({ ...CASO, valorImovel: 240000, sistema: "PRICE" });
    expect(x.entrada).toBe(r.entrada);
    expect(x.parcela).toBe(Math.min(...r.seguros.map((s) => s.primeiraParcela)));
  });

  it("não sugere nada para quem não entra no programa", () => {
    expect(imoveisQueCabem({ ...CASO, temFinanciamento: true }, lista, "SAC")).toEqual([]);
  });
});
