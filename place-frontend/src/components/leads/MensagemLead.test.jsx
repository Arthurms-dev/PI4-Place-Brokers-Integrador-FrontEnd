import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MensagemLead } from "./MensagemLead";

describe("mensagem do lead no cartão", () => {
  it("mensagem longa começa em 2 linhas e abre inteira com um toque, mantendo as quebras de linha", async () => {
    const texto = "Interesse em: Araçá Prime\nPrefere conversar com um especialista\nAutorizou o contato";
    render(<MensagemLead texto={texto} />);
    const botao = screen.getByRole("button", { name: /ver a mensagem inteira/i });
    const corpo = botao.querySelector("span");
    expect(corpo).toHaveClass("line-clamp-2", "whitespace-pre-line");
    expect(corpo.textContent).toBe(texto);

    await userEvent.click(botao);
    expect(botao).toHaveAttribute("aria-expanded", "true");
    expect(corpo).not.toHaveClass("line-clamp-2");
  });

  it("mensagem curta aparece inteira, sem botão", () => {
    render(<MensagemLead texto="Interesse em: Carneiros Park" />);
    expect(screen.getByText("Interesse em: Carneiros Park")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
