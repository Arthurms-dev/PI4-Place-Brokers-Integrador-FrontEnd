import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { LiberarAtrasados } from "./LiberarAtrasados";
import { definirApto, listarAtrasados } from "@/services/roleta";

vi.mock("@/services/roleta", () => ({ listarAtrasados: vi.fn(), definirApto: vi.fn() }));

const carla = { corretorId: "c3", nome: "Carla Melo", equipe: "Power House", chegouEm: "2026-10-30T13:30:00Z", apto: false };

describe("Liberar quem chegou depois das 10h", () => {
  beforeEach(() => vi.clearAllMocks());

  it("sem atrasados não mostra nada", async () => {
    listarAtrasados.mockResolvedValue([]);
    const { container } = render(<LiberarAtrasados />);
    await waitFor(() => expect(listarAtrasados).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it("libera o corretor e passa a oferecer tirar da roleta", async () => {
    listarAtrasados.mockResolvedValueOnce([carla]).mockResolvedValue([{ ...carla, apto: true }]);
    definirApto.mockResolvedValue({});
    render(<LiberarAtrasados />);
    expect(await screen.findByText(/Chegou às 10:30 · Power House/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Liberar Carla Melo" }));
    expect(await screen.findByRole("button", { name: "Tirar Carla Melo" })).toBeInTheDocument();
    expect(definirApto).toHaveBeenCalledWith("c3", true);
  });

  it("mostra o erro da API", async () => {
    listarAtrasados.mockResolvedValue([carla]);
    definirApto.mockRejectedValue(new Error("Esse corretor não é da sua equipe."));
    render(<LiberarAtrasados />);
    fireEvent.click(await screen.findByRole("button", { name: "Liberar Carla Melo" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Esse corretor não é da sua equipe.");
  });
});
