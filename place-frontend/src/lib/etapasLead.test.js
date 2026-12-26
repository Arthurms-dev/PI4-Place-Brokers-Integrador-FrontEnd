import { describe, expect, it } from "vitest";
import { caminhoDaVenda, passosQueFaltam, quadroDeLeads, respostaDaConversa } from "./etapasLead";

describe("etapas do lead", () => {
  it("diz só o que ainda falta", () => {
    expect(passosQueFaltam([])).toBe("pedir simulação ou querer visitar, mandar documentos, marcar visita ou fazer a visita");
    expect(passosQueFaltam(["interesse", "documentos", "visita_marcada"])).toBe("fazer a visita");
    expect(passosQueFaltam(["interesse", "documentos", "visita_marcada", "visita_realizada"])).toBe("fechar a venda");
  });

  it("avisa na segunda conversa e explica na terceira", () => {
    expect(respostaDaConversa({ renovou: true })).toEqual({ titulo: "Anotado. As 72 horas recomeçaram." });
    expect(respostaDaConversa({ renovou: true, precisaAvancar: true, etapas: [] }).detalhe).toMatch(/^Na próxima, só recomeça se o cliente avançar/);
    expect(respostaDaConversa({ renovou: false, precisaAvancar: true, etapas: [] }).titulo).toMatch(/não recomeçou/);
    // Lead trazido pelo próprio corretor não tem prazo: nada a cobrar.
    expect(respostaDaConversa({ renovou: false, precisaAvancar: false }).detalhe).toBeUndefined();
  });

  it("conta cada lead só na etapa mais adiantada, sem os encerrados", () => {
    const lead = (id, etapas, status = "em_atendimento") => ({ id, etapas, status });
    const caminho = caminhoDaVenda([
      lead("a"), lead("b", ["interesse"]), lead("c", ["visita_realizada", "visita_marcada"]), lead("d", ["documentos", "interesse"]), lead("e", ["interesse"], "perdido"),
    ]);
    expect(caminho.map((e) => e.leads.map((l) => l.id).join())).toEqual(["a", "b", "d", "", "c"]);
    expect(caminho.at(-1).passo).toBe("faça a proposta");
  });

  it("em cada etapa, mostra primeiro o lead com o prazo mais perto", () => {
    const lead = (id, vaiAoPainelEm) => ({ id, etapas: [], status: "em_atendimento", vaiAoPainelEm });
    const [conversando] = caminhoDaVenda([lead("sem"), lead("depois", "2026-12-28T12:00:00Z"), lead("antes", "2026-12-26T12:00:00Z")]);
    expect(conversando.leads.map((l) => l.id)).toEqual(["antes", "depois", "sem"]);
    expect(conversando.passo).toBe("ofereça simulação ou visita");
  });
});

describe("quadro do corretor", () => {
  const item = (id, status, etapas) => ({ lead: { id, status, etapas }, situacao: {} });

  it("cada lead aparece uma vez, na etapa mais adiantada, e a ordem da fila continua", () => {
    const colunas = quadroDeLeads([
      item("n", "novo"), item("c2", "em_atendimento"), item("c1", "em_atendimento", []),
      item("i", "em_atendimento", ["interesse"]), item("d", "em_atendimento", ["interesse", "documentos"]),
      item("vm", "em_atendimento", ["visita_marcada"]), item("vr", "em_atendimento", ["visita_marcada", "visita_realizada"]),
    ]);
    expect(colunas.map((c) => c.itens.map((i) => i.lead.id))).toEqual([["n"], ["c2", "c1"], ["i"], ["d"], ["vm", "vr"]]);
  });
});
