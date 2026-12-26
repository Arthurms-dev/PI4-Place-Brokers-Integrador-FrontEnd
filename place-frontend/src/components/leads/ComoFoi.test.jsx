import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ComoFoi } from "./ComoFoi";
import { anotarContato, contarConversa, CONTATO_RESPONDIDO } from "@/lib/contatoPendente";
import { registrarAtividade } from "@/services/leadAtividades";
import { encerrarLead } from "@/services/meusLeads";

vi.mock("@/services/leadAtividades", () => ({ registrarAtividade: vi.fn() }));
vi.mock("@/services/meusLeads", () => ({ encerrarLead: vi.fn() }));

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

  it("pelo quadro ou pelo botão Atualizar, pergunta na hora e já destaca a etapa", async () => {
    render(<ComoFoi />);
    act(() => contarConversa(ana, "documentos"));
    expect(screen.getByRole("dialog", { name: "O que ficou combinado?" })).toHaveTextContent("Com Ana Teste");
    expect(screen.queryByRole("button", { name: "Voltar" })).toBeNull();
    const botao = screen.getByRole("button", { name: "Vai mandar documentos" });
    expect(botao).toHaveClass("text-gold");
    await userEvent.setup().click(botao);
    expect(registrarAtividade).toHaveBeenCalledWith("l1", expect.objectContaining({ tipo: "observacao", resultado: "conversou", etapa: "documentos" }));
  });

  it("leva a etapa do cliente e avisa quando o prazo não recomeça", async () => {
    registrarAtividade.mockResolvedValue({ id: "t1", renovou: false, precisaAvancar: true, etapas: ["interesse"] });
    render(<ComoFoi />);
    act(() => anotarContato({ ...ana, precisaAvancar: true, etapas: ["interesse"] }, "whatsapp"));
    voltar();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Conversei" }));
    expect(screen.getByText(/só recomeça se o cliente mandar documentos, marcar visita ou fazer a visita/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Quer visitar" }));
    expect(registrarAtividade).toHaveBeenCalledWith("l1", expect.objectContaining({ etapa: "interesse" }));
    expect(await screen.findByRole("status")).toHaveTextContent("o prazo não recomeçou");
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

  it("número errado encerra o lead; fechar não pergunta de novo", async () => {
    encerrarLead.mockResolvedValue({ ...ana, status: "perdido", saidaMotivo: "numero_errado" });
    render(<ComoFoi />);
    act(() => anotarContato(ana, "whatsapp"));
    voltar();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Desistiu ou o número está errado" }));
    await user.click(screen.getByRole("button", { name: "Número errado" }));
    await user.click(screen.getByRole("button", { name: "Encerrar lead" }));
    expect(encerrarLead).toHaveBeenCalledWith("l1", "numero_errado");
    expect(await screen.findByText("Lead encerrado. O seu gerente foi avisado.")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    voltar();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
