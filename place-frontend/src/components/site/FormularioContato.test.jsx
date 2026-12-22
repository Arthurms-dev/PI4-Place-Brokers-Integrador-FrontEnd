import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

vi.mock("@/services/leadsPublico", () => ({ enviarLead: vi.fn().mockResolvedValue({}) }));
vi.mock("@/services/eventos", () => ({ registrarEvento: vi.fn() }));

import FormularioContato from "./FormularioContato";
import { enviarLead } from "@/services/leadsPublico";

async function preencher(user, segmento) {
  render(<MemoryRouter><FormularioContato opcoes={[{ id: "e1", title: "Araçá Prime", city: "Recife" }]} /></MemoryRouter>);
  expect(screen.queryByLabelText("O que você procura?")).not.toBeInTheDocument();
  await user.selectOptions(screen.getByLabelText("Empreendimento de interesse"), "Ainda não decidi");
  await user.type(screen.getByLabelText("Nome"), "Ana");
  await user.type(screen.getByLabelText("WhatsApp (com DDD)"), "81999998888");
  await user.type(screen.getByLabelText("E-mail"), "ana@x.com");
  await user.click(screen.getByRole("checkbox", { name: /Autorizo a Place/ }));
  if (segmento) await user.selectOptions(screen.getByLabelText("O que você procura?"), segmento);
  await user.click(screen.getByRole("button", { name: "Quero falar com um especialista" }));
}

describe("Formulário de contato, ainda não decidi", () => {
  beforeEach(() => vi.clearAllMocks());

  it("pede o segmento antes de enviar", async () => {
    await preencher(userEvent.setup());
    expect(screen.getByText("Escolha o que você procura.")).toBeInTheDocument();
    expect(enviarLead).not.toHaveBeenCalled();
  });

  it("manda o segmento escolhido", async () => {
    await preencher(userEvent.setup(), "Litoral");
    expect(enviarLead).toHaveBeenCalledWith(expect.objectContaining({ empreendimento: null, segmento: "litoral" }));
  });

  it("quem ainda não sabe também consegue enviar, sem segmento", async () => {
    await preencher(userEvent.setup(), "Ainda não sei");
    expect(enviarLead).toHaveBeenCalledWith(expect.objectContaining({ segmento: "" }));
  });
});
