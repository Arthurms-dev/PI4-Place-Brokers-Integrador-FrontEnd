import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AprovarClientes } from "./AprovarClientes";
import { decidirCliente, listarClientesParaAprovar } from "@/services/aprovacoes";

vi.mock("@/services/aprovacoes", () => ({ listarClientesParaAprovar: vi.fn(), decidirCliente: vi.fn() }));

const maria = { id: "k1", nome: "Maria Souza", telefone: "81999998888", observacoes: null, criadoEm: "2026-12-22T12:00:00Z", corretor: { id: "c1", nome: "Bruno Lima" } };

describe("Clientes para aprovar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    listarClientesParaAprovar.mockResolvedValue([maria]);
    decidirCliente.mockResolvedValue({});
  });

  it("sem cadastro esperando, não mostra nada", async () => {
    listarClientesParaAprovar.mockResolvedValue([]);
    const { container } = render(<AprovarClientes />);
    await waitFor(() => expect(listarClientesParaAprovar).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it("aprova e tira da lista", async () => {
    render(<AprovarClientes />);
    expect(await screen.findByText(/Bruno Lima · cadastrado em/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Aprovar Maria Souza" }));
    await waitFor(() => expect(screen.queryByText("Maria Souza")).not.toBeInTheDocument());
    expect(decidirCliente).toHaveBeenCalledWith("k1", true);
  });

  it("recusar pede confirmação, porque apaga o cadastro", async () => {
    render(<AprovarClientes />);
    fireEvent.click(await screen.findByRole("button", { name: "Recusar Maria Souza" }));
    expect(decidirCliente).not.toHaveBeenCalled();
    expect(screen.getByText(/apaga este cadastro da carteira de Bruno Lima/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirmar recusa de Maria Souza" }));
    await waitFor(() => expect(decidirCliente).toHaveBeenCalledWith("k1", false));
  });
});
