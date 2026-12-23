import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import MeusLeadsPage from "./MeusLeadsPage";
import { registrarAtividade } from "@/services/leadAtividades";
import { aceitarLead, atualizarStatusLead, listarMeusLeads } from "@/services/meusLeads";

vi.mock("@/services/empreendimentos", () => ({ listarEmpreendimentos: vi.fn().mockResolvedValue([{ id: 1, capa_url: "/um.jpg" }]) }));
vi.mock("@/services/leadAtividades", () => ({ listarRetornos: vi.fn().mockResolvedValue([]), registrarAtividade: vi.fn(), listarAtividades: vi.fn().mockResolvedValue([]) }));
vi.mock("@/services/vendas", () => ({ listarVendas: vi.fn().mockResolvedValue([]), listarVendasPerdidas: vi.fn().mockResolvedValue([]) }));
vi.mock("@/services/meusLeads", () => ({
  listarMeusLeads: vi.fn(), listarClientes: vi.fn().mockResolvedValue([{ id: "c1", nome: "Cliente da Carteira", telefone: "81900000009", criadoEm: "2026-12-01T12:00:00Z" }]),
  atualizarStatusLead: vi.fn(), criarCliente: vi.fn(), levarLeadParaCarteira: vi.fn(), aceitarLead: vi.fn(),
}));

const min = (m) => new Date(Date.now() + m * 60000).toISOString();
const lead = (id, nome, status, m, extra) => ({ id, nome, status, telefone: "81900000000", criadoEm: min(m), empreendimento: { id: 1, nome: "Residencial Um" }, ...extra });

function abrir(endereco = "/corretor/leads") {
  render(<MemoryRouter initialEntries={[endereco]}><Routes><Route path="/corretor/leads" element={<MeusLeadsPage />} /></Routes></MemoryRouter>);
  return userEvent.setup();
}

beforeEach(() => {
  window.scrollTo = vi.fn();
  registrarAtividade.mockReset().mockResolvedValue({});
  atualizarStatusLead.mockReset().mockImplementation(async (id, status) => lead(id, "Ana Teste", status, -20));
  listarMeusLeads.mockResolvedValue([lead("b", "Beto Teste", "em_atendimento", -900), lead("a", "Ana Teste", "novo", -20), lead("p", "Paula Teste", "perdido", -9000)]);
});

describe("Meus leads", () => {
  it("abre na ficha de quem espera; o contato fica registrado e a ficha não troca sozinha", async () => {
    const user = abrir();
    const ficha = await screen.findByRole("article", { name: "Ficha de Ana Teste" });
    expect(within(screen.getByRole("region", { name: "Precisam de você" })).getByText("Esperando contato há 20 min")).toBeInTheDocument();
    const whats = within(ficha).getByRole("link", { name: "Chamar no WhatsApp" });
    whats.addEventListener("click", (e) => e.preventDefault());
    await user.click(whats);
    expect(registrarAtividade).toHaveBeenCalledWith("a", expect.objectContaining({ tipo: "whatsapp" }));
    expect(atualizarStatusLead).toHaveBeenCalledWith("a", "em_atendimento");
    expect(await screen.findByRole("region", { name: "Em conversa" })).toBeInTheDocument();
    expect(screen.getByRole("article", { name: "Ficha de Ana Teste" })).toBeInTheDocument();
  });

  it("toque na lista troca a ficha; Voltar fecha no celular", async () => {
    const user = abrir();
    await user.click(await screen.findByRole("button", { name: /Beto Teste/ }));
    expect(screen.getByRole("article", { name: "Ficha de Beto Teste" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Meus leads" }).parentElement).toHaveClass("max-lg:hidden");
    await user.click(screen.getByRole("button", { name: "Leads" }));
    expect(screen.getByRole("heading", { name: "Meus leads" }).parentElement).not.toHaveClass("max-lg:hidden");
  });

  it("lead da roleta: sem nome na tela até aceitar; depois abre a ficha", async () => {
    listarMeusLeads.mockResolvedValue([lead("r", null, "novo", -1, { telefone: null, aceiteAte: min(9) })]);
    aceitarLead.mockResolvedValue(lead("r", "Rita Teste", "em_atendimento", -1));
    const user = abrir();
    const faixa = await screen.findByRole("region", { name: "Novo lead da roleta" });
    expect(screen.queryByRole("article")).toBeNull();
    await user.click(within(faixa).getByRole("button", { name: "Aceitar lead" }));
    expect(await screen.findByRole("article", { name: "Ficha de Rita Teste" })).toBeInTheDocument();
  });

  it("abas: perdidos e carteira", async () => {
    const user = abrir();
    await user.click(await screen.findByRole("tab", { name: /Perdidos/ }));
    expect(await screen.findByRole("article", { name: "Ficha de Paula Teste" })).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: /Minha carteira/ }));
    expect(screen.getByRole("heading", { name: "Cliente da Carteira" })).toBeInTheDocument();
  });
});
