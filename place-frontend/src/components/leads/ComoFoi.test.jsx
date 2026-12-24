import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ComoFoi } from "./ComoFoi";
import { anotarContato, CONTATO_RESPONDIDO } from "@/lib/contatoPendente";
import { registrarAtividade } from "@/services/leadAtividades";
import { pedirSaidaLead } from "@/services/meusLeads";

vi.mock("@/services/leadAtividades", () => ({ registrarAtividade: vi.fn() }));
vi.mock("@/services/meusLeads", () => ({ pedirSaidaLead: vi.fn() }));

const ana = { id: "l1", nome: "Ana Teste" };
const voltar = () => act(() => { document.dispatchEvent(new Event("visibilitychange")); });

describe("Como foi o contato", () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    registrarAtividade.mockResolvedValue({ id: "t1" });
  });

  it("só pergunta depois de um contato, quando o corretor volta para a tela", async () => {
    render(<ComoFoi />);
    voltar();
    expect(screen.queryByRole("dialog")).toBeNull();
    act(() => anotarContato(ana, "whatsapp"));
    expect(screen.queryByRole("dialog")).toBeNull();
    voltar();
    expect(screen.getByRole("dialog", { name: "Como foi com Ana Teste?" })).toBeInTheDocument();
  });

  it("conversa pede o que ficou combinado e avisa as telas", async () => {
    const respondeu = vi.fn();
    window.addEventListener(CONTATO_RESPONDIDO, respondeu);
    render(<ComoFoi />);
    act(() => anotarContato(ana, "ligacao"));
    voltar();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Conversei" }));
    expect(registrarAtividade).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Pediu simulação" }));
    expect(registrarAtividade).toHaveBeenCalledWith("l1", expect.objectContaining({ tipo: "ligacao", resultado: "conversou", descricao: "Pediu simulação." }));
    expect(await screen.findByRole("status")).toHaveTextContent("As 72 horas recomeçaram");
    expect(respondeu).toHaveBeenCalled();
    window.removeEventListener(CONTATO_RESPONDIDO, respondeu);
  });

  it("não respondeu vira tentativa, e retorno leva a data", async () => {
    const { unmount } = render(<ComoFoi />);
    act(() => anotarContato(ana, "whatsapp"));
    voltar();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Não respondeu" }));
    expect(registrarAtividade).toHaveBeenCalledWith("l1", { tipo: "whatsapp", resultado: "nao_atendeu" });
    unmount();

    render(<ComoFoi />);
    await user.click(screen.getByRole("button", { name: "Conversei" }));
    await user.click(screen.getByRole("button", { name: "Pediu para retornar" }));
    await user.click(screen.getByRole("button", { name: "Amanhã, 9h" }));
    await user.click(screen.getByRole("button", { name: "Marcar retorno" }));
    expect(registrarAtividade).toHaveBeenLastCalledWith("l1", expect.objectContaining({ resultado: "conversou", proximoContatoEm: expect.any(String) }));
  });

  it("número errado vai para o gerente; fechar não pergunta de novo", async () => {
    pedirSaidaLead.mockResolvedValue({ ...ana, saidaPedida: "numero_errado" });
    render(<ComoFoi />);
    act(() => anotarContato(ana, "whatsapp"));
    voltar();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Desistiu ou o número está errado" }));
    await user.click(screen.getByRole("button", { name: "Número errado" }));
    await user.click(screen.getByRole("button", { name: "Pedir saída ao gerente" }));
    expect(pedirSaidaLead).toHaveBeenCalledWith("l1", "numero_errado");
    expect(await screen.findByText("Pedido enviado ao seu gerente.")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    voltar();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
