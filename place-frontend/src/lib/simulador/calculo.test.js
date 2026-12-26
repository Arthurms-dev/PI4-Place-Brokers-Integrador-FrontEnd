import { describe, expect, it } from "vitest";
import { calcularSubsidio, detalharSeguro, encargosDaObra, imoveisQueCabem, jurosDaObra, mesesAteAsChaves, rendaNecessaria, simular, somarMeses } from "./calculo";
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
    ["Recife", 270000, 280000], ["Jaboatão dos Guararapes", 255000, 270000], ["Cabo de Santo Agostinho", 240000, 255000], ["Garanhuns", 235000, 250000],
  ])("teto de %s sobe de %d para %d", (cidade, antes, depois) => {
    expect(em("2027-01-03", { cidade, valorImovel: antes + 1 })).toMatchObject({ motivo: "teto", teto: antes });
    expect(em("2027-01-04", { cidade, valorImovel: depois }).ok).toBe(true);
    expect(em("2027-01-04", { cidade, valorImovel: depois + 1 })).toMatchObject({ motivo: "teto", teto: depois });
  });

  it("avisa onde o número ainda é o de 2026", () => {
    expect(em("2027-01-04")).toMatchObject({ regrasConferidas: true, subsidioSemNorma: true, tetoSemNorma: false });
    expect(em("2027-01-04", { cidade: "Vitória de Santo Antão" }).tetoSemNorma).toBe(true);
    expect(em("2027-01-04", { renda: 6000 }).subsidioSemNorma).toBe(false);
    expect(em("2026-12-23")).toMatchObject({ subsidioSemNorma: false, tetoSemNorma: false });
  });
});

describe("fora do Minha Casa, Minha Vida", () => {
  it.each(CAIXA_LINHAS)("bate com a simulação da Caixa: $nome", (caixa) => {
    const { linha, sistema, prazo, entrada, financiamento, jurosEfetivos } = caixa;
    const r = simular({ ...CASO, valorImovel: 450000, renda: 20000, nascimento: "1991-03-15", data: "2026-12-24", obraCaixa: true, ...caixa.dados, linha, sistema });
    expect(r).toMatchObject({ ok: true, prazo, entrada, financiamento, jurosEfetivos });
    expect(r.jurosNominais).toBeCloseTo(caixa.juros, 4);
    const [s] = r.seguros;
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

describe("até as chaves", () => {
  const base = { financiamento: 176000, juros: 4.5, taxaAdministracao: 0, nascimento: CASO.nascimento, data: CASO.data };

  it.each([
    ["terreno de 40 mil e 15% de obra", 64000, 12, 0.113, 713.04],
    ["metade liberada", 140000, 10.5, 0.15, 1437],
    ["tudo liberado", 280000, 10.5, 0.15, 2874],
  ])("juros e TR do mês: %s", (_, liberado, juros, tr, esperado) => {
    expect(Math.abs(jurosDaObra(liberado, juros, tr) - esperado)).toBeLessThan(0.51); // exemplos publicados, arredondados ao real
  });

  it("começa pelo terreno, sobe com a obra e chega ao financiamento inteiro no último mês", () => {
    const { seguros } = regrasEm(CASO.data);
    const e = encargosDaObra({ ...base, seguro: seguros[0], meses: 20 });
    expect(e).toHaveLength(20);
    expect([...e].sort((a, b) => a - b)).toEqual(e);
    const mip = 176000 * 0.000085; // seguro A, até 30 anos
    expect(e.at(-1)).toBeCloseTo(jurosDaObra(176000, 4.5, 0.17) + mip, 1);
    expect(e[0]).toBeGreaterThan(jurosDaObra(17600, 4.5, 0.17)); // 10% do terreno já na assinatura
    expect(encargosDaObra({ ...base, seguro: seguros[0], meses: 20, pronto: 0.5 })[0]).toBeGreaterThan(jurosDaObra(96800, 4.5, 0.17));
  });

  it("conta os meses até a entrega prevista", () => {
    expect(mesesAteAsChaves({ status: "obras", previsao_entrega: "2028-06-01" }, "2026-12-23")).toBe(18);
    expect(mesesAteAsChaves({ status: "pronto", previsao_entrega: "2028-06-01" }, "2026-12-23")).toBe(0);
    expect(mesesAteAsChaves({ status: "obras", previsao_entrega: "2026-01-01" }, "2026-12-23")).toBe(0);
    expect(mesesAteAsChaves(undefined)).toBe(0);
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

  it("fora do Minha Casa, Minha Vida, sugere os imóveis dos outros segmentos", () => {
    const outros = [...lista, imovel(9, "450000.00", { segmento: "medio_padrao" })];
    const cabem = (linha) => imoveisQueCabem({ ...CASO, renda: 20000, linha }, outros, "SAC").map((c) => c.empreendimento.id);
    expect(cabem("sbpe")).toEqual([6, 9]);
    expect(cabem("mcmv")).toEqual([]);
  });

  it("não sugere nada para quem não entra no programa", () => {
    expect(imoveisQueCabem({ ...CASO, temFinanciamento: true }, lista, "SAC")).toEqual([]);
  });
});
