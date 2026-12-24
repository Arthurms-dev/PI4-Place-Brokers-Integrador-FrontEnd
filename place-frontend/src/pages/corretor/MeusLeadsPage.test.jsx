import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import MeusLeadsPage from "./MeusLeadsPage";
import { encerrarLead, listarClientes, listarMeusLeads } from "@/services/meusLeads";

vi.mock("@/services/empreendimentos", () => ({ listarEmpreendimentos: vi.fn().mockResolvedValue([]) }));
vi.mock("@/services/leadAtividades", () => ({ listarRetornos: vi.fn().mockResolvedValue([]), registrarAtividade: vi.fn(), listarAtividades: vi.fn().mockResolvedValue([]) }));
vi.mock("@/services/vendas", () => ({ listarVendas: vi.fn().mockResolvedValue([]), listarVendasPerdidas: vi.fn().mockResolvedValue([]) }));
vi.mock("@/services/meusLeads", () => ({
  listarMeusLeads: vi.fn(), listarClientes: vi.fn().mockResolvedValue([]),
  atualizarStatusLead: vi.fn(), criarCliente: vi.fn(), levarLeadParaCarteira: vi.fn(), aceitarLead: vi.fn(), encerrarLead: vi.fn(),
}));

const min = (m) => new Date(Date.now() + m * 60000).toISOString();
const lead = (id, nome, status, m, extra) => ({ id, nome, status, telefone: "81900000000", criadoEm: min(m), empreendimento: { id: 1, nome: "Residencial Um" }, ...extra });
const abrir = (endereco = "/corretor/leads") => { render(<MemoryRouter initialEntries={[endereco]}><MeusLeadsPage /></MemoryRouter>); return userEvent.setup(); };

describe("Meus leads", () => {
  beforeEach(() => {
    listarMeusLeads.mockResolvedValue([lead("a", "Ana Teste", "novo", -20), lead("b", "Beto Teste", "em_atendimento", -900)]);
  });

  it("o cartão tem só WhatsApp e ligação; o resto fica na ficha", async () => {
    const user = abrir();
    const nome = await screen.findByRole("button", { name: "Ana Teste" });
    expect(screen.getByRole("link", { name: "WhatsApp de Ana Teste" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ligar para Ana Teste" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Agendar visita" })).toBeNull();
    await user.click(nome);
    expect(within(screen.getByRole("dialog", { name: "Ficha de Ana Teste" })).getByRole("button", { name: "Agendar visita" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("encerrado some para o corretor: sai da lista, da carteira e não há aba de perdidos", async () => {
    encerrarLead.mockResolvedValue(lead("b", "Beto Teste", "perdido", -900, { saidaMotivo: "nao_quer_contato", telefone: null }));
    listarClientes.mockResolvedValueOnce([{ id: "c1", nome: "Beto Teste", leadOrigem: { id: "b" } }, { id: "c2", nome: "Caio Teste", leadOrigem: null }]);
    const user = abrir("/corretor/leads?lead=b");
    await user.click(await screen.findByRole("button", { name: "Encerrar lead" }));
    expect(screen.getByRole("button", { name: "Encerrar lead" })).toBeDisabled();
    expect(within(screen.getByRole("group", { name: "Motivo" })).getAllByRole("button").map((x) => x.textContent)).toEqual([
      "DesistiuNão quer comprar agora", "Sem renda", "Já comprou", "Número errado", "Não quer contatoPediu para não ser mais procurado",
    ]);
    await user.click(screen.getByRole("button", { name: /Não quer contato/ }));
    listarMeusLeads.mockResolvedValue([lead("a", "Ana Teste", "novo", -20)]);
    await user.click(screen.getByRole("button", { name: "Encerrar lead" }));
    expect(encerrarLead).toHaveBeenCalledWith("b", "nao_quer_contato");
    expect(await screen.findByText("Lead de Beto Teste encerrado. O seu gerente foi avisado.")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByRole("button", { name: "Beto Teste" })).toBeNull();
    expect(screen.queryByText("Perdidos")).toBeNull();
    await user.click(screen.getByText("Carteira"));
    expect(screen.getByText("Caio Teste")).toBeInTheDocument();
    expect(screen.queryByText("Beto Teste")).toBeNull();
  });

  it("o endereço com ?lead= abre direto na ficha", async () => {
    abrir("/corretor/leads?lead=b");
    expect(await screen.findByRole("dialog", { name: "Ficha de Beto Teste" })).toBeInTheDocument();
  });

  it("lead da roleta não mostra o nome antes de aceitar", async () => {
    listarMeusLeads.mockResolvedValue([lead("r", null, "novo", -1, { telefone: null, aceiteAte: min(9) })]);
    abrir("/corretor/leads?lead=r");
    expect(await screen.findByRole("region", { name: "Novo lead da roleta" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
