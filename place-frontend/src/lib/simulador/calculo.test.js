import { describe, expect, it } from "vitest";
import { calcularSubsidio, detalharSeguro, imoveisQueCabem, rendaNecessaria, simular, somarMeses } from "./calculo";
import { CAIXA, CAIXA_LINHAS } from "./caixa.gabarito";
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
    expect(simular({ ...CASO, data: "2027-04-01" }).regrasConferidas).toBe(false);
  });
});

describe("regras de 2027 (Resolução CCFGTS 1.171)", () => {
  const em = (data, mais) => simular({ ...CASO, valorImovel: 200000, data, ...mais });

  it.each([
    [3100, true, 4.5, 4.5],
    [6000, true, 7.66, 7],
    [6000, false, 8.16, 7.5],
    [9000, true, 7.66, 7.66],
    [11000, true, 10, 9],
    [12500, true, 10, 10],
  ])("renda de %d, cotista %s: %d até 03/01 e %d depois", (renda, cotista, antes, depois) => {
    expect(em("2027-01-03", { renda, cotista }).jurosNominais).toBe(antes);
    expect(em("2027-01-04", { renda, cotista }).jurosNominais).toBe(depois);
  });

  it.each([
    ["Recife", 270000, 280000], ["Jaboatão dos Guararapes", 255000, 270000], ["Cabo de Santo Agostinho", 240000, 255000], ["Garanhuns", 235000, 250000], ["Vitória de Santo Antão", 225000, 240000],
  ])("teto de %s sobe de %d para %d", (cidade, antes, depois) => {
    expect(em("2027-01-03", { cidade, valorImovel: antes + 1 })).toMatchObject({ motivo: "teto", teto: antes });
    expect(em("2027-01-04", { cidade, valorImovel: depois }).ok).toBe(true);
    expect(em("2027-01-04", { cidade, valorImovel: depois + 1 })).toMatchObject({ motivo: "teto", teto: depois });
  });

  it("avisa onde o número ainda é o de 2026", () => {
    expect(em("2027-01-04")).toMatchObject({ regrasConferidas: true, subsidioSemNorma: true });
    expect(em("2027-01-04", { renda: 6000 }).subsidioSemNorma).toBe(false);
    expect(em("2026-12-23")).toMatchObject({ subsidioSemNorma: false });
  });
});

describe("fora do Minha Casa, Minha Vida", () => {
  it.each(CAIXA_LINHAS)("bate com a simulação da Caixa: $nome", (caixa) => {
    const { linha, sistema, prazo, entrada, financiamento, jurosEfetivos } = caixa;
    const caso = { ...CASO, valorImovel: 450000, renda: 20000, nascimento: "1991-03-15", data: "2026-12-24", obraCaixa: true, ...caixa.dados, linha, sistema };
    const r = simular(caso);
    expect(r).toMatchObject({ ok: true, prazo, jurosEfetivos });
    // No limite da renda, o financiado difere do da Caixa em R$ 70 (67 centavos na parcela): ela arredonda alguma conta que não aparece.
    expect(Math.abs(r.financiamento - financiamento)).toBeLessThan(caixa.noLimite ? 75 : 0.005);
    expect(Math.abs(r.entrada - entrada)).toBeLessThan(caixa.noLimite ? 75 : 0.005);
    expect(r.jurosNominais).toBeCloseTo(caixa.juros, 4);
    // A tabela é conferida com o mesmo valor financiado da Caixa.
    const regras = regrasEm(caso.data);
    const s = detalharSeguro(regras.segurosLinhas[0], {
      ...caso, financiamento, prazo, juros: r.jurosNominais, taxaAdministracao: r.taxaAdministracao, subsidio: 0,
      tarifaAvaliacao: linha === "sbpe" ? (caso.obraCaixa ? 0 : regras.linhas.sbpe.tarifaAvaliacao) : undefined,
    }, regras);
    expect(s.parcelas).toHaveLength(prazo);
    for (const [numero, prestacao, mip, total, saldo] of caixa.parcelas) {
      expect(s.parcelas[numero - 1]).toMatchObject({ numero, prestacao, mip, total, saldo });
    }
    expect(s).toMatchObject({ ultimaParcela: caixa.ultimaParcela, total: caixa.total, cet: caixa.cet, cesh: caixa.cesh });
    expect(Math.abs(s.primeiraParcela - caixa.primeiraParcela)).toBeLessThan(0.021);
  });

  const ALTO = { ...CASO, valorImovel: 600000, renda: 20000 };

  it("SBPE: sem obra da Caixa, cota de 80% no SAC e 70% na Price; com a taxa que o corretor informar", () => {
    const sac = simular({ ...ALTO, linha: "sbpe" });
    expect(sac).toMatchObject({ ok: true, financiamento: 480000, entrada: 120000, subsidio: 0, jurosEfetivos: 11.49, taxaAdministracao: 25 });
    expect(simular({ ...ALTO, linha: "sbpe", sistema: "PRICE", renda: 30000 }).financiamento).toBe(420000);
    expect(simular({ ...ALTO, linha: "sbpe", jurosEfetivos: 12 }).jurosEfetivos).toBe(12);
  });

  it("SBPE na Price: a renda é medida pela parcela do SAC, mas a parcela máxima do cliente vale para a que ele paga", () => {
    const caso = { ...ALTO, linha: "sbpe", sistema: "PRICE", renda: 10000 };
    const price = simular(caso);
    expect(price.financiamento).toBeCloseTo(simular({ ...caso, sistema: "SAC", prazo: 360 }).financiamento, 2);
    expect(price.seguros[0].primeiraParcela).toBeLessThan(2500);
    expect(simular({ ...caso, parcelaMaxima: 2000 }).seguros[0].primeiraParcela).toBeCloseTo(2000, 1);
  });

  it("Pró-Cotista: juros de 8,66%, só com 3 anos de FGTS e imóvel até R$ 1 milhão", () => {
    expect(simular({ ...ALTO, linha: "pro_cotista" })).toMatchObject({ ok: true, jurosNominais: 8.66, financiamento: 480000 });
    expect(simular({ ...ALTO, linha: "pro_cotista", sistema: "PRICE" }).financiamento).toBe(360000);
    expect(simular({ ...ALTO, linha: "pro_cotista", cotista: false }).motivo).toBe("cotista");
    expect(simular({ ...ALTO, linha: "pro_cotista", valorImovel: 1000001 })).toMatchObject({ motivo: "teto", teto: 1000000 });
    expect(simular({ ...ALTO, linha: "pro_cotista", temFinanciamento: true }).motivo).toBe("outro_financiamento");
  });

  it("SBPE aceita quem já tem imóvel ou financiamento, até o teto do SFH", () => {
    expect(simular({ ...ALTO, linha: "sbpe", temOutroImovel: true, temFinanciamento: true }).ok).toBe(true);
    expect(simular({ ...ALTO, linha: "sbpe", valorImovel: 2250001 })).toMatchObject({ motivo: "teto", teto: 2250000 });
  });
});

describe("renda necessária", () => {
  it("acha a menor renda que leva à menor entrada da linha", () => {
    const { renda, entrada } = rendaNecessaria(CASO);
    expect(entrada).toBeLessThan(simular(CASO).entrada);
    expect(simular({ ...CASO, renda }).financiamento).toBe(176000);
    expect(simular({ ...CASO, renda: renda - 50 }).financiamento).toBeLessThan(176000);
  });

  it("com uma entrada em mente, a renda pedida é menor", () => {
    const meta = rendaNecessaria(CASO, 60000);
    expect(meta.entrada).toBeLessThanOrEqual(60000);
    expect(meta.renda).toBeLessThan(rendaNecessaria(CASO).renda);
    expect(meta.renda).toBeGreaterThan(CASO.renda);
  });

  it("não pede renda que tira o cliente do programa", () => {
    expect(rendaNecessaria({ ...CASO, valorImovel: 600000, renda: 11000, cotista: false })).toBeNull();
  });
});
