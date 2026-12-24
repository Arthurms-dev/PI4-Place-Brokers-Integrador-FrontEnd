import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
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
    await user.click(screen.getByRole("button", { name: "Marcar saída" }));
    expect(marcarSaida).toHaveBeenCalledWith("l1", "sem_renda");
    expect(atualizarLead).toHaveBeenCalledWith(novo);
    expect(await screen.findByText("Saída de Davi Melo marcada: sem renda.")).toBeInTheDocument();
  });

  it("pedido do corretor chega com o motivo escolhido: o gerente só confirma", async () => {
    const marcarSaida = vi.fn().mockResolvedValue({ ...lead, status: "perdido", saidaMotivo: "desistiu" });
    tela({ marcarSaida, leads: [{ ...lead, saidaPedida: "desistiu", tentativas: 2 }] });
    expect(screen.getByText("Pediu saída: desistiu")).toBeInTheDocument();
    expect(screen.getByText(/2 tentativas seguidas/)).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("button", { name: "Marcar saída" }));
    expect(marcarSaida).toHaveBeenCalledWith("l1", "desistiu");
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
