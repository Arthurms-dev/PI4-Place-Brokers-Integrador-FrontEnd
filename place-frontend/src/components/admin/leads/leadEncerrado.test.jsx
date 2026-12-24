import { expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { LeadDetailsDrawer } from "./LeadDetailsDrawer";

vi.mock("@/services/leadAtividades", () => ({ listarAtividades: vi.fn().mockResolvedValue([]), registrarAtividade: vi.fn() }));

const lead = { id: "l1", nome: "Davi Melo", telefone: "81999998888", status: "perdido", criadoEm: "2026-12-01T12:00:00Z", origem: "site", corretor: null, empreendimento: null };
const abrir = (extra) => render(<MemoryRouter><LeadDetailsDrawer lead={{ ...lead, ...extra }} corretores={[]} onClose={vi.fn()} /></MemoryRouter>);

it("o admin vê o lead encerrado, mas não reabre, não repassa nem converte", () => {
  const { unmount } = abrir({ saidaMotivo: "ja_comprou" });
  expect(screen.getByText(/Só o gerente da equipe reabre/)).toBeInTheDocument();
  expect(screen.queryByLabelText("Corretor responsável")).toBeNull();
  expect(screen.queryByRole("button", { name: "Converter em cliente" })).toBeNull();
  unmount();
  abrir({ status: "novo", saidaMotivo: null });
  expect(screen.getByRole("button", { name: "Converter em cliente" })).toBeInTheDocument();
});
