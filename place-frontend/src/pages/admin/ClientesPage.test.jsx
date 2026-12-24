import { expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import ClientesPage from "./ClientesPage";

vi.mock("@/components/clientes/AprovarClientes", () => ({ AprovarClientes: () => null }));
vi.mock("@/services/meusLeads", () => ({
  listarClientes: vi.fn().mockResolvedValue([
    { id: "1", nome: "Beto Teste", telefone: "81900000001", corretorId: "c1", corretor: { id: "c1", nome: "Ana Reis" }, criadoEm: "2026-12-01T12:00:00Z" },
    { id: "2", nome: "Carla Teste", telefone: "81900000002", corretorId: "c1", corretor: { id: "c1", nome: "Ana Reis" }, criadoEm: "2026-12-02T12:00:00Z" },
  ]),
  criarCliente: vi.fn(),
}));
vi.mock("@/services/vendas", () => ({ listarVendas: vi.fn().mockResolvedValue([]) }));
vi.mock("@/services/admin/leads", () => ({ getCorretores: vi.fn().mockResolvedValue([{ id: "c1", nome: "Ana Reis" }]) }));

it("a busca do topo abre já filtrada e a planilha sai com o nome do corretor", async () => {
  let planilha;
  URL.createObjectURL = vi.fn((blob) => { planilha = blob; return "blob:teste"; });
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  render(<MemoryRouter initialEntries={["/admin/clientes?busca=Beto"]}><ClientesPage /></MemoryRouter>);
  expect(await screen.findByRole("heading", { name: "Beto Teste" })).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Carla Teste" })).toBeNull();
  await userEvent.setup().click(screen.getByRole("button", { name: "Baixar planilha" }));
  const texto = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsText(planilha); });
  expect(texto).toContain('"Beto Teste";"81900000001";"";"Ana Reis"');
});
