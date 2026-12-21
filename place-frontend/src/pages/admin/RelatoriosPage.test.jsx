import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import RelatoriosPage from "./RelatoriosPage";

vi.mock("@/services/vendas", () => ({ listarVendas: vi.fn(() => Promise.resolve([])) }));
vi.mock("@/services/admin/leads", () => ({ getLeads: vi.fn(() => Promise.resolve([])) }));
vi.mock("@/services/admin/agendamentos", () => ({ getAgendamentos: vi.fn(() => Promise.resolve([])) }));
const zero = { leadsRecebidos: 0, aceites: 0, tempoAceiteMin: null, visitas: 0, vendas: 0, vgv: 0, conversaoLeadVisita: null, conversaoVisitaVenda: null };
vi.mock("@/services/desempenho", () => ({
  getPainelDesempenho: vi.fn(() => Promise.resolve({
    periodo: { de: "2026-11-22", ate: "2026-12-21", dias: 30 }, anterior: { de: "2026-10-23", ate: "2026-11-21" },
    total: { atual: zero, anterior: zero }, equipes: [],
    corretores: [{ id: "c1", nome: "Bruno Lima", ativo: true, equipe: null, posicao: 1, atual: zero, anterior: zero }],
  })),
}));

function Endereco() {
  const { search } = useLocation();
  return <output data-testid="endereco">{search}</output>;
}

function abrir(url = "/admin/relatorios") {
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes><Route path="/admin/relatorios" element={<><RelatoriosPage /><Endereco /></>} /></Routes>
    </MemoryRouter>,
  );
}

describe("Relatórios com Desempenho dentro (abas)", () => {
  it("abre em Vendas, sem o ranking de corretores repetido", async () => {
    abrir();
    expect(await screen.findByRole("tab", { name: "Vendas", selected: true })).toBeInTheDocument();
    expect(await screen.findByText("VGV por empreendimento")).toBeInTheDocument();
    expect(screen.queryByText(/Ranking de corretores \(VGV/)).not.toBeInTheDocument();
  });

  it("a aba Corretores e equipes mostra o ranking, e o endereço guarda a aba", async () => {
    abrir();
    await userEvent.setup().click(await screen.findByRole("tab", { name: "Corretores e equipes" }));
    expect(await screen.findByRole("heading", { name: "Ranking dos corretores" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Relatórios"]);
    expect(screen.getByTestId("endereco")).toHaveTextContent("?aba=pessoas");
  });

  it("o link antigo de Desempenho (?aba=pessoas) cai direto na aba certa", async () => {
    abrir("/admin/relatorios?aba=pessoas");
    expect(await screen.findByRole("tab", { name: "Corretores e equipes", selected: true })).toBeInTheDocument();
  });
});
