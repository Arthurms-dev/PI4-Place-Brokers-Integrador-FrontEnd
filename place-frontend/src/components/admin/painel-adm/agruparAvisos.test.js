import { describe, expect, it } from "vitest";
import { agruparAvisosIguais } from "./agruparAvisos";

const aviso = (id, date, title = "Tentativas de abrir área sem permissão", description = "Usuário sem nome (corretor) tentou 5 vezes.") =>
  ({ id, title, description, date, tagLabel: "Atenção", tagTone: "gold" });

describe("avisos de segurança iguais", () => {
  it("viram um item só, com a contagem e a data do mais recente", () => {
    const r = agruparAvisosIguais([aviso("a", "2026-12-21"), aviso("b", "2026-12-21"), aviso("c", "2026-12-20"), aviso("d", "2026-12-19", "Formulário enviado muitas vezes")]);
    expect(r.map((x) => [x.id, x.vezes, x.date])).toEqual([["a", 3, "2026-12-21"], ["d", 1, "2026-12-19"]]);
  });

  it("texto diferente não junta; lista vazia ou ausente passa direto", () => {
    expect(agruparAvisosIguais([aviso("a", "2026-12-21"), aviso("b", "2026-12-21", undefined, "Outro texto")])).toHaveLength(2);
    expect(agruparAvisosIguais([])).toEqual([]);
    expect(agruparAvisosIguais(undefined)).toBeUndefined();
  });
});
