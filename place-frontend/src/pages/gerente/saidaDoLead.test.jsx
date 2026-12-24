import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { LeadsDoTime } from "./GerenteLeadsPage";

vi.mock("@/services/empreendimentos", () => ({ listarEmpreendimentos: vi.fn().mockResolvedValue([]) }));

const lead = { id: "l1", nome: "Davi Melo", telefone: "81999998888", status: "em_atendimento", criadoEm: "2026-12-01T12:00:00Z", corretor: { id: "c1", nome: "Bruno" }, saidaMotivo: null };
const tela = (props) => render(
  // A ficha do lead já aberta pelo endereço, como na busca do topo.
  <MemoryRouter initialEntries={["/gerente/leads?lead=l1"]}>
    <LeadsDoTime membros={[{ id: "c1", nome: "Bruno", ativo: true }]} leads={[lead]} carregando={false} erro="" atualizarLead={vi.fn()} titulo="Leads" descricao={() => ""} {...props} />
  </MemoryRouter>,
);

describe("saída do lead", () => {
  it("o gerente escolhe o motivo, confirma e a lista atualiza", async () => {
    const novo = { ...lead, status: "perdido", saidaMotivo: "sem_renda" };
    const marcarSaida = vi.fn().mockResolvedValue(novo);
    const atualizarLead = vi.fn();
    tela({ marcarSaida, atualizarLead });
    const user = userEvent.setup();
    await user.selectOptions(screen.getByRole("combobox", { name: "Saída de Davi Melo" }), "sem_renda");
    expect(marcarSaida).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Encerrar lead" }));
    expect(marcarSaida).toHaveBeenCalledWith("l1", "sem_renda");
    expect(atualizarLead).toHaveBeenCalledWith(novo);
    expect(await screen.findByText("Lead de Davi Melo encerrado: sem renda.")).toBeInTheDocument();
  });

  it("encerrado pelo corretor: o gerente vê o motivo e pode reabrir com o mesmo corretor", async () => {
    const reatribuir = vi.fn().mockResolvedValue({ ...lead, status: "novo" });
    tela({ marcarSaida: vi.fn(), reatribuir, leads: [{ ...lead, status: "perdido", saidaMotivo: "desistiu", encerradoPeloCorretor: true, tentativas: 2 }] });
    expect(screen.getByText("Encerrado pelo corretor: desistiu")).toBeInTheDocument();
    expect(screen.getByText(/2 tentativas seguidas/)).toBeInTheDocument();
    const user = userEvent.setup();
    await user.selectOptions(screen.getByRole("combobox", { name: "Reatribuir Davi Melo" }), "c1");
    await user.click(screen.getByRole("button", { name: "Confirmar" }));
    expect(reatribuir).toHaveBeenCalledWith("l1", "c1");
    // A mensagem passa da ficha para a página quando a ficha fecha.
    await waitFor(() => expect(screen.getByText("Lead de Davi Melo reaberto com Bruno.")).toBeInTheDocument());
  });

  it("só o gerente reabre: o diretor vê o motivo, sem o botão", () => {
    tela({ leads: [{ ...lead, status: "perdido", saidaMotivo: "desistiu" }] });
    expect(screen.getByText(/Só o gerente da equipe reabre/)).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Reatribuir Davi Melo" })).not.toBeInTheDocument();
  });

  it("não quer contato: fica no histórico do gerente, sem telefone", () => {
    tela({ marcarSaida: vi.fn(), leads: [{ ...lead, telefone: null, email: null, status: "perdido", saidaMotivo: "nao_quer_contato" }] });
    expect(screen.getByText("Não quer contato")).toBeInTheDocument();
    expect(screen.getByText(/O contato fica guardado, sem aparecer aqui/)).toBeInTheDocument();
    expect(screen.queryByText(/99999/)).not.toBeInTheDocument();
  });

  it("some depois de marcada, em lead vendido e para o diretor", () => {
    const { unmount } = tela({ marcarSaida: vi.fn(), leads: [{ ...lead, status: "perdido", saidaMotivo: "desistiu" }] });
    expect(screen.getByText("Desistiu")).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Saída de Davi Melo" })).not.toBeInTheDocument();
    unmount();
    const vendido = tela({ marcarSaida: vi.fn(), leads: [{ ...lead, status: "convertido" }] });
    expect(screen.queryByRole("combobox", { name: "Saída de Davi Melo" })).not.toBeInTheDocument();
    vendido.unmount();
    tela({});
    expect(screen.queryByRole("combobox", { name: "Saída de Davi Melo" })).not.toBeInTheDocument();
  });
});
