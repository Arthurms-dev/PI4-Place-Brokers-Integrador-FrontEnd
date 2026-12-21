import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import PendenciasDrivePanel from "./PendenciasDrivePanel";
import { listarPendenciasDrive } from "@/services/pendenciasDrive";

vi.mock("@/services/pendenciasDrive", () => ({ listarPendenciasDrive: vi.fn() }));

describe("pendências do Google Drive em Empreendimentos", () => {
  it("sem pendência vira uma linha só, com o botão de atualizar", async () => {
    listarPendenciasDrive.mockResolvedValue({ itens: [], haMais: false });
    render(<PendenciasDrivePanel />);
    expect(await screen.findByText("Google Drive: nenhum PDF aguardando conferência.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Atualizar" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Pendências do Google Drive" })).not.toBeInTheDocument();
  });

  it("com pendência mostra o bloco completo", async () => {
    listarPendenciasDrive.mockResolvedValue({ itens: [{ id: "p1", arquivoNome: "Tabela Araçá.pdf", motivo: "sem_vinculo", modificadoEm: "2026-12-20T12:00:00Z" }], haMais: false });
    render(<PendenciasDrivePanel />);
    expect(await screen.findByText("Tabela Araçá.pdf")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Pendências do Google Drive" })).toBeInTheDocument();
  });
});
