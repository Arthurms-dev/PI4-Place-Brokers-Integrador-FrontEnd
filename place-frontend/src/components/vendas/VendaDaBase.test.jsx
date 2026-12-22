import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { VendaDaBase } from "./VendaDaBase";
import { registrarVendaDaBase } from "@/services/vendas";

vi.mock("@/services/vendas", () => ({ registrarVendaDaBase: vi.fn() }));
vi.mock("@/services/gerente", () => ({ getEquipe: vi.fn().mockResolvedValue({ membros: [{ id: "c1", nome: "Bruno Lima", ativo: true }, { id: "c2", nome: "Caio Inativo", ativo: false }] }) }));
vi.mock("@/services/empreendimentos", () => ({ listarEmpreendimentos: vi.fn().mockResolvedValue([{ id: "e1", nome: "Carneiros Park" }]) }));

async function preencher() {
  await screen.findByRole("option", { name: "Bruno Lima" });
  await screen.findByRole("option", { name: "Carneiros Park" });
  const muda = (rotulo, value) => fireEvent.change(screen.getByLabelText(rotulo), { target: { value } });
  muda(/Nome completo/, "Maria Souza");
  muda(/Telefone/, "81999998888");
  muda(/Empreendimento/, "e1");
  muda(/Valor da venda/, "21000000");
  muda(/Corretor que vendeu/, "c1");
  fireEvent.click(screen.getByRole("button", { name: "Conferir" }));
}

describe("Venda de cliente da base", () => {
  beforeEach(() => vi.clearAllMocks());

  it("só oferece corretor ativo e aponta o que falta", async () => {
    render(<VendaDaBase onClose={() => {}} onRegistrada={() => {}} />);
    await screen.findByRole("option", { name: "Bruno Lima" });
    expect(screen.queryByRole("option", { name: "Caio Inativo" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Conferir" }));
    expect(screen.getByText("Escolha quem vendeu.")).toBeInTheDocument();
  });

  it("mostra a conferência antes de registrar", async () => {
    const onRegistrada = vi.fn();
    registrarVendaDaBase.mockResolvedValue({ id: "v1" });
    render(<VendaDaBase onClose={() => {}} onRegistrada={onRegistrada} />);
    await preencher();
    expect(screen.getByText("Confira a venda")).toBeInTheDocument();
    expect(registrarVendaDaBase).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Registrar venda" }));
    await waitFor(() => expect(onRegistrada).toHaveBeenCalledWith({ id: "v1" }));
    expect(registrarVendaDaBase).toHaveBeenCalledWith(expect.objectContaining({ nome: "Maria Souza", valor: 210000, corretorId: "c1", unidade: null }));
  });

  it("erro da API volta para o formulário, sem perder o que foi digitado", async () => {
    registrarVendaDaBase.mockRejectedValue(new Error("Essa venda já foi registrada."));
    render(<VendaDaBase onClose={() => {}} onRegistrada={() => {}} />);
    await preencher();
    fireEvent.click(screen.getByRole("button", { name: "Registrar venda" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("já foi registrada");
    expect(screen.getByLabelText(/Nome completo/)).toHaveValue("Maria Souza");
  });
});
