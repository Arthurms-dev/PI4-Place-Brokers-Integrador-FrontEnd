import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Outlet, Route, Routes } from "react-router-dom";
import VendasPage from "./VendasPage";
import { listarVendas } from "@/services/vendas";

vi.mock("@/services/vendas", () => ({ listarVendas: vi.fn(), criarVenda: vi.fn(), decidirVenda: vi.fn() }));
vi.mock("@/services/empreendimentos", () => ({ listarEmpreendimentos: vi.fn().mockResolvedValue([]) }));
vi.mock("@/services/meusLeads", () => ({ listarClientes: vi.fn().mockResolvedValue([]) }));

const venda = (id, status, valor, corretor = "João Santos") => ({
  id, status, valor, criado_em: "2026-09-16T12:00:00Z", confirmado_em: null, unidade: null,
  cliente: { id: `k${id}`, nome: `Cliente ${id}` }, corretor: { id: "c1", nome: corretor }, empreendimento: { id: "e1", nome: "Carneiros Park" },
});

function abrir(cargo) {
  render(
    <MemoryRouter initialEntries={["/vendas"]}>
      <Routes>
        <Route element={<Outlet context={{ user: { id: "c1", nome: "João Santos", cargo } }} />}>
          <Route path="/vendas" element={<VendasPage />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe("tela de vendas", () => {
  beforeEach(() => vi.mocked(listarVendas).mockReset());

  it("sem venda aguardando nem recusada, mostra só o VGV, e o corretor não vê o próprio nome em cada venda", async () => {
    vi.mocked(listarVendas).mockResolvedValue([venda("1", "confirmada", 356000)]);
    abrir("corretor");
    expect(await screen.findByText("Cliente 1")).toBeInTheDocument();
    expect(screen.getByText("VGV confirmado")).toBeInTheDocument();
    expect(screen.queryByText("Aguardando confirmação")).not.toBeInTheDocument();
    expect(screen.queryByText("Recusadas", { selector: "p" })).not.toBeInTheDocument();
  });

  it("com venda aguardando, o cartão aparece; a gestão vê o nome do corretor", async () => {
    vi.mocked(listarVendas).mockResolvedValue([venda("1", "pendente", 200000, "Ana Reis")]);
    abrir("gerente");
    expect(await screen.findByText("Cliente 1, com Ana Reis")).toBeInTheDocument();
    expect(screen.getByText("Aguardando confirmação")).toBeInTheDocument();
  });
});
