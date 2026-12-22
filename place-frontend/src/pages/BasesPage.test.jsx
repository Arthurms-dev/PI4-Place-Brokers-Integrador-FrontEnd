import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/services/bases", () => ({ gerarBase: vi.fn(), listarBases: vi.fn() }));
vi.mock("@/services/empreendimentos", () => ({ listarEmpreendimentos: vi.fn(async () => [{ id: "e1", nome: "Araçá Prime" }]) }));

import BasesPage from "./BasesPage";
import { gerarBase, listarBases } from "@/services/bases";

beforeEach(() => {
  vi.clearAllMocks();
  listarBases.mockResolvedValue([]);
});

async function preencher(user) {
  await user.type(screen.getByLabelText("Nome da campanha"), "Feirão");
  await screen.findByRole("option", { name: "Araçá Prime" });
}

describe("Base para campanha", () => {
  it("gera por empreendimento, mostra a lista e imprime", async () => {
    gerarBase.mockResolvedValue({ id: "b1", leads: [{ nome: "Carla Souza", telefone: "81999998888", empreendimento: "Araçá Prime", criadoEm: "2026-03-05T12:00:00Z", corretor: "Bruno" }] });
    window.print = vi.fn();
    const user = userEvent.setup();
    render(<BasesPage />);
    await preencher(user);
    await user.selectOptions(screen.getByLabelText("Empreendimento ou segmento"), "Araçá Prime");
    await user.click(screen.getByRole("button", { name: "Gerar base" }));

    const linha = (await screen.findByText("Carla Souza")).closest("tr");
    expect(within(linha).getByText("05/03/2026")).toBeInTheDocument();
    expect(within(linha).getByText("Bruno")).toBeInTheDocument();
    expect(gerarBase).toHaveBeenCalledWith(expect.objectContaining({ campanha: "Feirão", empreendimentoId: "e1", segmento: null }));
    expect(listarBases).toHaveBeenCalledTimes(2);
    await user.click(screen.getByRole("button", { name: "Imprimir" }));
    expect(window.print).toHaveBeenCalled();
  });

  it("sem lead no segmento, avisa e não oferece imprimir", async () => {
    gerarBase.mockResolvedValue({ id: null, leads: [] });
    const user = userEvent.setup();
    render(<BasesPage />);
    await preencher(user);
    await user.selectOptions(screen.getByLabelText("Empreendimento ou segmento"), "Litoral");
    await user.click(screen.getByRole("button", { name: "Gerar base" }));
    expect(await screen.findByText(/Nenhum lead com esses filtros/)).toBeInTheDocument();
    expect(gerarBase).toHaveBeenCalledWith(expect.objectContaining({ empreendimentoId: null, segmento: "litoral" }));
    expect(screen.queryByRole("button", { name: "Imprimir" })).not.toBeInTheDocument();
  });

  it("mostra o erro de cada campo", async () => {
    gerarBase.mockRejectedValue(Object.assign(new Error("Verifique os campos destacados."), { fieldErrors: { foco: "Escolha um empreendimento ou um segmento." } }));
    render(<BasesPage />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Gerar base" }));
    expect(await screen.findByText("Escolha um empreendimento ou um segmento.")).toBeInTheDocument();
  });
});
