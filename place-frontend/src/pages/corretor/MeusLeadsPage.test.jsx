import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import MeusLeadsPage from "./MeusLeadsPage";
import { atualizarStatusLead, listarMeusLeads, encerrarLead } from "@/services/meusLeads";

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

  it("encerra o lead com motivo, e só o gerente reabre", async () => {
    const encerrado = lead("b", "Beto Teste", "perdido", -900, { saidaMotivo: "sem_renda", encerradoPeloCorretor: true, vaiAoPainelEm: "2026-12-24T23:01:00Z" });
    encerrarLead.mockResolvedValue(encerrado);
    const user = abrir("/corretor/leads?lead=b");
    await user.click(await screen.findByRole("button", { name: "Encerrar lead" }));
    expect(screen.getByRole("button", { name: "Encerrar lead" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Sem renda" }));
    listarMeusLeads.mockResolvedValue([encerrado]);
    await user.click(screen.getByRole("button", { name: "Encerrar lead" }));
    expect(encerrarLead).toHaveBeenCalledWith("b", "sem_renda");
    expect(await screen.findByText(/Você encerrou: sem renda/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Encerrar lead" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Retomar atendimento" })).toBeNull();
    expect(screen.queryByText(/Vai para o painel/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Registrar atendimento" })).toBeNull();
  });

  it("lead perdido antes da regra nova pode ser retomado", async () => {
    listarMeusLeads.mockResolvedValue([lead("p", "Pia Teste", "perdido", -9000, { saidaMotivo: null })]);
    atualizarStatusLead.mockResolvedValue(lead("p", "Pia Teste", "em_atendimento", -9000));
    const user = abrir("/corretor/leads?lead=p");
    await user.click(await screen.findByRole("button", { name: "Retomar atendimento" }));
    expect(atualizarStatusLead).toHaveBeenCalledWith("p", "em_atendimento");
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
