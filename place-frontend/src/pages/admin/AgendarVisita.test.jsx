import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AgendamentosPage from "./AgendamentosPage";
import { getClientes } from "@/services/admin/agendamentos";

vi.mock("@/services/admin/agendamentos", () => ({
  getAgendamentos: vi.fn().mockResolvedValue([]),
  getClientes: vi.fn(),
  getEmpreendimentos: vi.fn().mockResolvedValue([{ id: "e1", nome: "Residencial Um" }]),
}));
vi.mock("@/services/admin/leads", () => ({ getCorretores: vi.fn().mockResolvedValue([{ id: "c1", nome: "Ana Reis" }]) }));

const lead = { nome: "Beto Teste", telefone: "(81) 90000-0001", corretorId: "c1", empreendimentoId: "e1" };
const abrir = () => render(<MemoryRouter initialEntries={[{ pathname: "/admin/agendamentos", state: { lead } }]}><AgendamentosPage /></MemoryRouter>);

describe("agendar visita pela ficha do lead", () => {
  beforeEach(() => getClientes.mockReset());

  it("abre o formulário com o corretor, o imóvel e o cliente do lead", async () => {
    getClientes.mockResolvedValue([{ id: "cli1", nome: "Beto Teste", telefone: "81900000001", corretorId: "c1" }]);
    abrir();
    expect(await screen.findByLabelText(/^Corretor/)).toHaveValue("c1");
    expect(screen.getByRole("combobox", { name: /^(Empreendimento|Imóvel)/ })).toHaveValue("e1");
    expect(screen.getByRole("combobox", { name: /^Cliente/ })).toHaveValue("cli1");
    expect(screen.queryByText(/ainda não está na lista de clientes/)).toBeNull();
  });

  it("avisa quando o lead ainda não virou cliente", async () => {
    getClientes.mockResolvedValue([]);
    abrir();
    expect(await screen.findByText(/Beto Teste ainda não está na lista de clientes/)).toBeInTheDocument();
  });
});
