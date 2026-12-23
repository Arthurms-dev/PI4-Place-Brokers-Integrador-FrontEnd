import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import RhPage from "./RhPage";
import { listarCandidaturas } from "@/services/trabalheConosco";

vi.mock("@/services/trabalheConosco", async (original) => ({
  ...(await original()),
  listarCandidaturas: vi.fn(),
  listarVagas: vi.fn().mockResolvedValue([]),
}));

describe("candidaturas do RH", () => {
  it("sem nenhuma candidatura, mostra só o aviso, sem abas e filtros zerados", async () => {
    vi.mocked(listarCandidaturas).mockResolvedValue([]);
    render(<MemoryRouter><RhPage /></MemoryRouter>);
    expect(await screen.findByText(/Nenhuma candidatura ainda/)).toBeInTheDocument();
    expect(screen.queryByRole("tablist", { name: "Status" })).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Buscar candidatura" })).not.toBeInTheDocument();
  });

  it("com candidatura, abas e filtros aparecem", async () => {
    vi.mocked(listarCandidaturas).mockResolvedValue([{ id: "c1", nome: "Ana", email: "a@exemplo.invalid", telefone: "81999990000", status: "novo", area: "corretor", criadoEm: "2026-12-20T12:00:00Z" }]);
    render(<MemoryRouter><RhPage /></MemoryRouter>);
    expect(await screen.findByRole("article", { name: "Ficha de Ana" })).toBeInTheDocument();
    expect(screen.getByRole("tablist", { name: "Status" })).toBeInTheDocument();
  });
});
