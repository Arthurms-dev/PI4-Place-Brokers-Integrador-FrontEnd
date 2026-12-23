import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Outlet, Route, Routes } from "react-router-dom";
import CorretorHomePage from "./CorretorHomePage";
import { listarAgendamentos } from "@/services/agenda";
import { listarMeusAcessos } from "@/services/eventos";
import { listarRetornos, registrarAtividade } from "@/services/leadAtividades";
import { atualizarStatusLead, listarMeusLeads } from "@/services/meusLeads";

vi.mock("@/services/empreendimentos", async (original) => ({
  ...(await original()),
  listarEmpreendimentos: vi.fn().mockResolvedValue([
    { id: 1, nome: "Residencial Um", bairro: "Janga", status: "lancamento", capa_url: "/um.jpg" },
    { id: 2, nome: "Residencial Dois", bairro: "Piedade", status: "pronto", capa_url: "/dois.jpg" },
  ]),
}));
vi.mock("@/services/agenda", () => ({ listarAgendamentos: vi.fn() }));
vi.mock("@/services/meusLeads", () => ({ listarMeusLeads: vi.fn(), atualizarStatusLead: vi.fn() }));
vi.mock("@/services/vendas", () => ({ listarVendas: vi.fn().mockResolvedValue([]) }));
vi.mock("@/services/eventos", () => ({ listarMeusAcessos: vi.fn() }));
vi.mock("@/services/leadAtividades", () => ({ listarRetornos: vi.fn(), registrarAtividade: vi.fn() }));
vi.mock("@/services/roleta", () => ({ minhaRoleta: vi.fn().mockResolvedValue(null) }));
vi.mock("@/components/leads/AvisoNotificacoes", () => ({ AvisoNotificacoes: () => null }));

const as = (hora, minuto = 0) => new Date(2026, 11, 23, hora, minuto).toISOString();
const lead = (id, nome, minuto, extra) => ({ id, nome, telefone: "81900000000", status: "novo", criadoEm: as(14, minuto), empreendimento: { id: 1, nome: "Residencial Um" }, ...extra });
const visita = { id: 9, tipo: "visita_imovel", status: "confirmado", dataHora: as(16), cliente: { nome: "Diego Teste" }, empreendimento: { id: 2, nome: "Residencial Dois" } };

function abrir() {
  render(
    <MemoryRouter initialEntries={["/corretor"]}>
      <Routes>
        <Route element={<Outlet context={{ user: { id: "1", name: "Marina Teste", cargo: "corretor" } }} />}>
          <Route path="/corretor" element={<CorretorHomePage />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
  return userEvent.setup();
}

describe("Início do corretor", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 23, 15) });
    listarMeusLeads.mockResolvedValue([]);
    listarAgendamentos.mockResolvedValue([]);
    listarRetornos.mockResolvedValue([]);
    listarMeusAcessos.mockResolvedValue([]);
    registrarAtividade.mockReset().mockResolvedValue({});
    atualizarStatusLead.mockReset().mockResolvedValue({});
    return () => vi.useRealTimers();
  });

  it("destaca quem espera há mais tempo; depois do contato, passa para o próximo", async () => {
    listarMeusLeads.mockResolvedValue([lead("b", "Tiago Teste", 50), lead("a", "Cláudia Teste", 40)]);
    const user = abrir();
    expect(await screen.findByRole("heading", { name: "Cláudia Teste" })).toBeInTheDocument();
    expect(screen.getByText(/Depois: Tiago Teste/)).toBeInTheDocument();

    const whats = screen.getByRole("link", { name: "WhatsApp de Cláudia Teste" });
    whats.addEventListener("click", (e) => e.preventDefault());
    await user.click(whats);
    expect(registrarAtividade).toHaveBeenCalledWith("a", expect.objectContaining({ tipo: "whatsapp" }));
    expect(atualizarStatusLead).toHaveBeenCalledWith("a", "em_atendimento");
    expect(screen.getByRole("heading", { name: "Tiago Teste" })).toBeInTheDocument();
  });

  it("lead da roleta ainda sem aceite: só o botão de aceitar", async () => {
    listarMeusLeads.mockResolvedValue([lead("a", null, 58, { telefone: null, aceiteAte: as(15, 8) })]);
    abrir();
    expect(await screen.findByRole("heading", { name: "Novo lead da roleta" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Aceitar lead" })).toHaveAttribute("href", "/corretor/leads");
    expect(screen.queryByRole("link", { name: /WhatsApp/ })).toBeNull();
  });

  it("sem lead esperando, destaca a visita; o dia junta retornos e compromissos por hora", async () => {
    listarAgendamentos.mockResolvedValue([visita]);
    listarRetornos.mockResolvedValue([{ atividadeId: 1, nome: "Rafael Teste", telefone: "81900000001", proximoContatoEm: as(14), atrasado: true, nota: "Mandar a simulação" }, { atividadeId: 2, nome: "Sônia Teste", telefone: "81900000002", proximoContatoEm: new Date(2026, 11, 22, 9).toISOString(), atrasado: true }]);
    abrir();
    expect(await screen.findByRole("heading", { name: "Diego Teste" })).toBeInTheDocument();
    const linhas = within(await screen.findByRole("list", { name: "Seu dia" })).getAllByRole("listitem");
    expect(linhas[0]).toHaveTextContent("22/12Retornar para Sônia Teste");
    expect(linhas[1]).toHaveTextContent("14:00Retornar para Rafael TesteAtrasado.");
    expect(linhas[2]).toHaveAccessibleName("Agora, 15:00");
    expect(linhas[3]).toHaveTextContent("Visita com Diego Teste");
  });

  it("sem nada para fazer, mostra tudo em dia e os imóveis atualizados", async () => {
    abrir();
    expect(await screen.findByRole("heading", { name: "Tudo em dia" })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Imóveis atualizados" })).toBeInTheDocument();
    expect(screen.getByText(/Nada marcado para hoje/)).toBeInTheDocument();
  });
});
