import { describe, expect, it } from "vitest";
import { avisosDaRoleta, diaPorExtenso, horaRecife, motivoAguardando, situacaoDoCorretor } from "./roleta";

const base = { horario: { situacao: "chegada" }, iniciada: false, recebidosHoje: 0 };

describe("roleta nas telas", () => {
  it("hora e dia no fuso de Recife", () => {
    expect(horaRecife("2026-10-30T11:42:00Z")).toBe("08:42");
    expect(diaPorExtenso("2026-10-30")).toBe("sexta-feira, 30 de outubro");
  });

  it("corretor apto vê a posição e quantos leads recebeu", () => {
    const s = situacaoDoCorretor({ ...base, iniciada: true, recebidosHoje: 2, chegada: { ordem: 3, apto: true, chegouEm: "2026-10-30T11:05:00Z" } });
    expect(s.tom).toBe("ok");
    expect(s.titulo).toBe("Roleta de hoje: você é o nº 3");
    expect(s.detalhe).toContain("2 leads recebidos hoje. A roleta está distribuindo");
    expect(s.detalhe).not.toContain("Chegou às"); // hora exata só com o check-in pela internet
  });

  it("tirado da lista não recebe", () => {
    const s = situacaoDoCorretor({ ...base, horario: { situacao: "distribuindo" }, chegada: { ordem: 9, apto: false, chegouEm: "2026-10-30T12:20:00Z" } });
    expect(s.titulo).toBe("Você está na lista, mas sem receber leads");
  });

  it("lançado depois das 10h05: manda pedir a liberação ao gerente ou diretor", () => {
    const s = situacaoDoCorretor({ ...base, horario: { situacao: "distribuindo" }, chegada: { ordem: 9, apto: false, chegouEm: "2026-10-30T13:30:00Z" } });
    expect(s.detalhe).toContain("peça a liberação ao seu gerente ou diretor");
  });

  it("sem chegada: lembra de avisar a recepção até 09h; domingo não mostra nada", () => {
    expect(situacaoDoCorretor({ ...base, chegada: null }).tom).toBe("aviso");
    expect(situacaoDoCorretor({ ...base, horario: { situacao: "fechada" }, chegada: null })).toBeNull();
  });

  it("lista de reserva: das 09h05 às 10h o corretor ainda entra, na reserva", () => {
    const reserva = situacaoDoCorretor({ ...base, iniciada: true, horario: { situacao: "distribuindo", reservaAberta: true }, chegada: { ordem: 7, apto: true, reserva: true, chegouEm: "2026-10-30T12:20:00Z" } });
    expect(reserva.titulo).toBe("Roleta de hoje: você está na reserva (nº 7)");
    expect(reserva.detalhe).toContain("todos da lista principal com o mesmo foco tiverem recebido 2");
    const semChegada = situacaoDoCorretor({ ...base, horario: { situacao: "distribuindo", reservaAberta: true }, chegada: null });
    expect(semChegada).toMatchObject({ tom: "aviso", detalhe: "Avise a recepção: até as 10h você entra na reserva." });
    const depoisDas10 = situacaoDoCorretor({ ...base, horario: { situacao: "distribuindo", reservaAberta: false }, chegada: null });
    expect(depoisDas10.detalhe).toBe("As listas de hoje já fecharam.");
  });

  it("explica por que o lead está aguardando", () => {
    expect(motivoAguardando({ horario: { situacao: "chegada" }, iniciada: null })).toContain("9h15");
    expect(motivoAguardando({ horario: { situacao: "distribuindo" }, iniciada: { em: "x" } })).toContain("foco");
  });

  it("sem ninguém lançado, explica que falta a lista", () => {
    expect(motivoAguardando({ horario: { situacao: "chegada" }, iniciada: null })).toMatch(/Esperando a roleta começar/);
    expect(motivoAguardando({ horario: { situacao: "distribuindo" }, iniciada: null })).toMatch(/lançar o primeiro da lista/);
  });

  describe("avisos no topo da roleta", () => {
    const agora = new Date("2026-10-30T15:00:00Z").getTime();
    const ha = (min) => new Date(agora - min * 60000).toISOString();
    const painel = (aguardando, situacao = "distribuindo") => ({ horario: { situacao }, aguardando });

    it("lead parado há mais de 30 min com a roleta distribuindo", () => {
      const avisos = avisosDaRoleta(painel([{ nome: "Ana", criadoEm: ha(45) }, { nome: "Bia", criadoEm: ha(5) }]), agora);
      expect(avisos).toEqual(["1 lead está parado há mais de 30 min sem corretor: Ana."]);
    });

    it("não acusa parado fora da distribuição (lista abrindo ou roleta fechada)", () => {
      expect(avisosDaRoleta(painel([{ nome: "Ana", criadoEm: ha(300) }], "chegada"), agora)).toEqual([]);
      expect(avisosDaRoleta(painel([{ nome: "Ana", criadoEm: ha(300) }], "fechada"), agora)).toEqual([]);
    });

    it("lead com 6 dias avisa que sai da fila, mesmo com a roleta fechada", () => {
      const avisos = avisosDaRoleta(painel([{ nome: "Caio", criadoEm: ha(6 * 24 * 60 + 10) }], "fechada"), agora);
      expect(avisos).toEqual(["1 lead sai da fila da roleta em menos de 1 dia: Caio. Atribua em Leads."]);
    });

    it("resume vários e sem leads não avisa nada", () => {
      const muitos = ["A", "B", "C", "D"].map((nome) => ({ nome, criadoEm: ha(60) }));
      expect(avisosDaRoleta(painel(muitos), agora)[0]).toBe("4 leads estão parados há mais de 30 min sem corretor: A, B, C e mais 1.");
      expect(avisosDaRoleta(painel([]), agora)).toEqual([]);
      expect(avisosDaRoleta(null, agora)).toEqual([]);
    });
  });
});
