import { describe, expect, it } from "vitest";
import { leadsPorOrigem, origemDoLead, utmsDaMensagem } from "./origemLead";
import { linhaDeOrigem } from "./utm";

const comCampanha = (utms, status = "novo") => ({ origem: "site", status, mensagem: `Interesse em: Araçá Prime\n${linhaDeOrigem(utms)}` });

describe("origem do lead", () => {
  it("lê a linha de origem que o site grava na mensagem", () => {
    const m = `Interesse em: Araçá Prime\n${linhaDeOrigem({ utm_source: "facebook", utm_campaign: "araca-dez" })}\nAutorizou o contato`;
    expect(utmsDaMensagem(m)).toEqual({ utm_source: "facebook", utm_campaign: "araca-dez" });
    expect(utmsDaMensagem("Interesse em: Araçá Prime")).toBeNull();
  });

  it("rotula por fonte e campanha; sem campanha, pela origem do cadastro", () => {
    expect(origemDoLead(comCampanha({ utm_source: "facebook", utm_campaign: "araca-dez" }))).toBe("facebook · araca-dez");
    expect(origemDoLead(comCampanha({ utm_source: "google" }))).toBe("google");
    expect(origemDoLead({ origem: "site", mensagem: "Interesse em: Araçá Prime" })).toBe("Site, sem campanha");
    expect(origemDoLead({ origem: "corretor" })).toBe("Cadastrado pelo corretor");
  });

  it("agrupa, conta quem virou cliente e ordena da origem que mais traz lead", () => {
    const fb = { utm_source: "facebook", utm_campaign: "araca-dez" };
    const r = leadsPorOrigem([comCampanha(fb, "convertido"), comCampanha(fb), { origem: "corretor", status: "novo" }]);
    expect(r.map((i) => [i.rotulo, i.valor, i.convertidos])).toEqual([["facebook · araca-dez", 2, 1], ["Cadastrado pelo corretor", 1, 0]]);
    expect(r[0].extra).toBe("1 virou cliente · 50%");
  });
});
