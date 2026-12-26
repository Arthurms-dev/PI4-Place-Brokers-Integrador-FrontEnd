import { describe, expect, it } from "vitest";
import { filaDeLeads, quandoFalado, situacaoDoLead } from "./filaLeads";

const agora = new Date(2026, 11, 23, 15);
const em = (horas) => new Date(agora.getTime() + horas * 3600000).toISOString();
const lead = (id, status, extra) => ({ id, status, criadoEm: em(-100), ...extra });

describe("fila de leads em aberto", () => {
  it("quem precisa de contato vem primeiro: novo há mais tempo, lead quase perdido, retorno atrasado", () => {
    const leads = [
      lead("conversa", "em_atendimento"),
      lead("marcado", "em_atendimento"),
      lead("atrasado", "em_atendimento"),
      lead("quasePerdido", "em_atendimento", { vaiAoPainelEm: em(10) }),
      lead("novo2", "novo", { atribuidoEm: em(-0.1) }),
      lead("novo1", "novo", { atribuidoEm: em(-0.5) }),
    ];
    const grupos = filaDeLeads(leads, { marcado: { proximoContatoEm: em(2) }, atrasado: { proximoContatoEm: em(-2) } }, agora);
    expect(grupos.map((g) => [g.id, g.itens.map((i) => i.lead.id)])).toEqual([
      ["agora", ["novo1", "novo2", "quasePerdido", "atrasado"]],
      ["marcados", ["marcado"]],
      ["conversa", ["conversa"]],
    ]);
  });

  it("diz em português o que fazer e quando", () => {
    expect(situacaoDoLead(lead("a", "novo", { atribuidoEm: em(-0.3) }), null, agora).texto).toBe("Esperando contato há 18 min");
    expect(situacaoDoLead(lead("a", "novo", { atribuidoEm: em(0) }), null, agora).texto).toBe("Chegou agora");
    expect(situacaoDoLead(lead("a", "em_atendimento"), { proximoContatoEm: em(2) }, agora).texto).toBe("Retornar hoje, 17:00");
    expect(situacaoDoLead(lead("a", "em_atendimento", { vaiAoPainelEm: em(24) }), null, agora).texto).toBe("Prazo acaba amanhã, 15:00");
    // Passou do prazo e o lote do painel ainda não saiu (noite, domingo ou feriado).
    expect(situacaoDoLead(lead("a", "em_atendimento", { vaiAoPainelEm: em(-24) }), null, agora).texto).toBe("Prazo acabou ontem, 15:00");
    expect(quandoFalado(em(-24), agora)).toBe("ontem, 15:00");
    expect(quandoFalado(em(24), agora)).toBe("amanhã, 15:00");
    expect(quandoFalado(em(48), agora)).toMatch(/^sex\.?, 25\/12, 15:00$/);
  });
});
