import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
    render(<RhPage />);
    expect(await screen.findByText(/Nenhuma candidatura ainda/)).toBeInTheDocument();
    expect(screen.queryByRole("tablist", { name: "Status" })).not.toBeInTheDocument();
    expect(screen.queryByRole("searchbox", { name: "Buscar" })).not.toBeInTheDocument();
  });

  it("com candidatura, abas e filtros aparecem", async () => {
    vi.mocked(listarCandidaturas).mockResolvedValue([{ id: "c1", nome: "Ana", email: "a@exemplo.invalid", telefone: "81999990000", status: "novo", area: "corretor", criadoEm: "2026-12-20T12:00:00Z" }]);
    render(<RhPage />);
    expect(await screen.findByText("Ana")).toBeInTheDocument();
    expect(screen.getByRole("tablist", { name: "Status" })).toBeInTheDocument();
  });

  it("contato e anotações ficam na ficha, que abre no nome", async () => {
    vi.mocked(listarCandidaturas).mockResolvedValue([{ id: "c1", nome: "Ana", email: "a@exemplo.invalid", telefone: "81999990000", status: "novo", area: "corretor", criado_em: "2026-12-20T12:00:00Z" }]);
    render(<RhPage />);
    await userEvent.setup().click(await screen.findByRole("button", { name: "Ana" }));
    const ficha = within(screen.getByRole("dialog", { name: "Candidatura de Ana" }));
    expect(ficha.getByText("a@exemplo.invalid")).toBeInTheDocument();
    expect(ficha.getByRole("button", { name: "Salvar anotação" })).toBeInTheDocument();
  });
});
