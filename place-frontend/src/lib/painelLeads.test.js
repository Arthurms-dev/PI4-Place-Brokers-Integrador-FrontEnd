import { describe, expect, it } from "vitest";
import { proximoLote } from "./painelLeads";

describe("painel de leads", () => {
  it.each([
    ["segunda, 7h59", "2026-12-21T07:59:00-03:00", "hoje às 8h"],
    ["segunda, 8h em ponto", "2026-12-21T08:00:00-03:00", "hoje às 11h"],
    ["segunda, 14h01", "2026-12-21T14:01:00-03:00", "amanhã às 8h"],
    ["segunda, 23h (já é terça em UTC)", "2026-12-21T23:00:00-03:00", "amanhã às 8h"],
    ["sábado à tarde pula o domingo", "2026-12-26T15:00:00-03:00", "segunda às 8h"],
    ["domingo", "2026-12-27T09:00:00-03:00", "amanhã às 8h"],
  ])("%s", (_, agora, esperado) => {
    expect(proximoLote(new Date(agora))).toBe(esperado);
  });

  it("pula o feriado: na véspera do Natal o próximo lote é sábado", () => {
    expect(proximoLote(new Date("2026-12-24T15:00:00-03:00"), ["2026-12-25", "2027-01-01"])).toBe("sábado às 8h");
    expect(proximoLote(new Date("2026-12-25T09:00:00-03:00"), ["2026-12-25", "2027-01-01"])).toBe("amanhã às 8h");
  });
});
