import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Outlet, Route, Routes } from "react-router-dom";
import CorretorHomePage from "./CorretorHomePage";
import { listarMeusLeads } from "@/services/meusLeads";
import { listarRetornos, registrarAtividade } from "@/services/leadAtividades";
import { avisarResposta, contatoPendente } from "@/lib/contatoPendente";
import { atualizarStatusLead } from "@/services/meusLeads";

vi.mock("@/components/leads/AvisoNotificacoes", () => ({ AvisoNotificacoes: () => null }));
vi.mock("@/services/empreendimentos", () => ({ STATUS: {}, listarEmpreendimentos: vi.fn().mockResolvedValue([]) }));
vi.mock("@/services/agenda", () => ({ listarAgendamentos: vi.fn().mockResolvedValue([]) }));
vi.mock("@/services/vendas", () => ({ listarVendas: vi.fn().mockResolvedValue([]) }));
vi.mock("@/services/eventos", () => ({ listarMeusAcessos: vi.fn().mockResolvedValue([]) }));
vi.mock("@/services/roleta", () => ({ minhaRoleta: vi.fn().mockResolvedValue(null) }));
vi.mock("@/services/leadAtividades", () => ({ listarRetornos: vi.fn(), registrarAtividade: vi.fn() }));
vi.mock("@/services/meusLeads", () => ({ listarMeusLeads: vi.fn(), atualizarStatusLead: vi.fn() }));

const horas = (h) => new Date(Date.now() + h * 3600000).toISOString();
const abrir = () => render(
  <MemoryRouter>
    <Routes><Route element={<Outlet context={{ user: { id: "u1", name: "Ana Reis" } }} />}><Route index element={<CorretorHomePage />} /></Route></Routes>
  </MemoryRouter>,
);

describe("Para fazer agora", () => {
  beforeEach(() => listarRetornos.mockResolvedValue([]));

  it("mostra o lead que está para sair da lista do corretor", async () => {
    listarMeusLeads.mockResolvedValue([{ id: "l1", nome: "Beto Teste", telefone: "81900000001", status: "em_atendimento", criadoEm: horas(-60), vaiAoPainelEm: horas(20) }]);
    abrir();
    expect(await screen.findByRole("link", { name: "Beto Teste" })).toBeInTheDocument();
    expect(screen.getByText(/Prazo acaba/)).toBeInTheDocument();
    expect(screen.queryByText("Tudo em dia.")).toBeNull();
  });

  it("chamar um cliente de retorno pergunta como foi, e ele sai da lista depois da resposta", async () => {
    registrarAtividade.mockResolvedValue({});
    atualizarStatusLead.mockResolvedValue({});
    listarMeusLeads.mockResolvedValue([{ id: "l1", nome: "Beto Teste", telefone: "81900000001", status: "em_atendimento", criadoEm: horas(-60), precisaAvancar: true, etapas: ["interesse"] }]);
    listarRetornos.mockResolvedValue([{ atividadeId: "a1", leadId: "l1", nome: "Beto Teste", telefone: "81900000001", proximoContatoEm: horas(-1), atrasado: true, nota: "Mandar a simulação" }]);
    abrir();
    const botao = await screen.findByRole("link", { name: "WhatsApp de Beto Teste" });
    botao.addEventListener("click", (e) => e.preventDefault());
    fireEvent.click(botao);
    expect(contatoPendente()).toMatchObject({ id: "l1", tipo: "whatsapp", precisaAvancar: true, etapas: ["interesse"] });
    // Em máquina lenta, a tela pode ainda não estar ouvindo a resposta quando a lista aparece.
    await waitFor(() => {
      act(() => avisarResposta("l1"));
      expect(screen.queryByText("Retornar para Beto Teste")).toBeNull();
    });
  });

  it("sem ninguém esperando, diz que está tudo em dia", async () => {
    listarMeusLeads.mockResolvedValue([{ id: "l1", nome: "Beto Teste", status: "em_atendimento", criadoEm: horas(-5) }]);
    abrir();
    expect(await screen.findByText("Tudo em dia.")).toBeInTheDocument();
  });
});
