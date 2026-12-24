import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { PendenciasDoAdmin } from "./PendenciasDoAdmin";
import { listarMembros } from "@/services/admin/equipe";
import { getLeads } from "@/services/admin/leads";
import { listarVendas } from "@/services/vendas";

vi.mock("@/components/clientes/AprovarClientes", () => ({ AprovarClientes: () => null }));
vi.mock("@/services/admin/equipe", () => ({ listarMembros: vi.fn() }));
vi.mock("@/services/admin/leads", () => ({ getLeads: vi.fn() }));
vi.mock("@/services/vendas", () => ({ listarVendas: vi.fn() }));

const abrir = () => render(<MemoryRouter><PendenciasDoAdmin /></MemoryRouter>);

describe("Precisa de você, no Início do admin", () => {
  beforeEach(() => {
    getLeads.mockResolvedValue([]);
    listarMembros.mockResolvedValue([]);
    listarVendas.mockResolvedValue([]);
  });

  it("conta só o que depende do admin", async () => {
    getLeads.mockResolvedValue([
      { id: "1", status: "novo", corretor: null },
      { id: "2", status: "novo", corretor: { id: "c1" } },
      { id: "3", status: "novo", corretor: null, noPainelDesde: "2026-12-20T12:00:00Z" },
      { id: "4", status: "novo", corretor: null, comGerente: true },
      { id: "5", status: "perdido", corretor: null },
    ]);
    listarMembros.mockResolvedValue([{ id: "m1", cargo: "corretor", status: "pendente" }, { id: "m2", cargo: "corretor", status: "pendente" }, { id: "m3", cargo: "corretor", status: "aprovado" }]);
    listarVendas.mockResolvedValue([{ id: "v1", status: "pendente", valor: "250000" }, { id: "v2", status: "confirmada", valor: "1" }]);
    abrir();
    expect(await screen.findByRole("heading", { name: "1 lead sem corretor" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "2 corretores para aprovar" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "1 venda para confirmar" })).toBeInTheDocument();
  });

  it("avisa quando uma parte não carregou, em vez de dizer que está tudo em dia", async () => {
    listarVendas.mockRejectedValue(new Error("falhou"));
    abrir();
    expect(await screen.findByRole("alert")).toHaveTextContent("Não deu para conferir todas as pendências");
  });
});
