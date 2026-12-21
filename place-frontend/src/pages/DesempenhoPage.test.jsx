import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DesempenhoPage from "./DesempenhoPage";

const zero = { leadsRecebidos: 0, aceites: 0, tempoAceiteMin: null, visitas: 0, vendas: 0, vgv: 0, conversaoLeadVisita: null, conversaoVisitaVenda: null };
const ind = (x) => ({ ...zero, ...x });
const painel = {
  periodo: { de: "2026-11-22", ate: "2026-12-21", dias: 30 },
  anterior: { de: "2026-10-23", ate: "2026-11-21" },
  total: { atual: ind({ vgv: 430000, vendas: 2, leadsRecebidos: 6, tempoAceiteMin: 6 }), anterior: ind({ vgv: 200000, vendas: 1, tempoAceiteMin: 9 }) },
  equipes: [
    { id: "e1", nome: "Power House", corretores: 2, posicao: 1, atual: ind({ vgv: 430000 }), anterior: ind({}) },
    { id: "e2", nome: "Águia", corretores: 1, posicao: 2, atual: ind({}), anterior: ind({}) },
  ],
  corretores: [
    { id: "c2", nome: "Bruno Lima", ativo: true, equipe: { id: "e1", nome: "Power House" }, posicao: 1, atual: ind({ vgv: 250000, vendas: 1 }), anterior: ind({}) },
    { id: "c1", nome: "Ana Reis", ativo: true, equipe: { id: "e1", nome: "Power House" }, posicao: 2, atual: ind({ vgv: 180000, vendas: 1 }), anterior: ind({ vgv: 200000 }) },
    { id: "c3", nome: "Carla Melo", ativo: false, equipe: { id: "e2", nome: "Águia" }, posicao: 3, atual: ind({}), anterior: ind({}) },
  ],
};

describe("tela de desempenho", () => {
  it("gestão vê os indicadores, o ranking das equipes e o dos corretores por VGV", async () => {
    const carregar = vi.fn().mockResolvedValue(painel);
    render(<DesempenhoPage cargo="admin" carregar={carregar} />);

    const ranking = await screen.findByRole("heading", { name: "Ranking dos corretores" });
    const linhas = within(ranking.closest("section")).getAllByRole("listitem");
    expect(linhas.map((l) => within(l).getByLabelText(/º lugar/).textContent)).toEqual(["1", "2", "3"]);
    expect(within(linhas[0]).getByText("Bruno Lima")).toBeInTheDocument();
    expect(within(linhas[2]).getByText("Inativo")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Ranking das equipes" })).toBeInTheDocument();
    expect(screen.getAllByText("R$ 430 mil")[0]).toHaveClass("text-gold");
    expect(carregar).toHaveBeenCalledWith(expect.objectContaining({ equipeId: "" }));
  });

  it("filtrar por equipe pede de novo à API com a equipe", async () => {
    const carregar = vi.fn().mockResolvedValue(painel);
    render(<DesempenhoPage cargo="admin" carregar={carregar} />);
    await userEvent.setup().selectOptions(await screen.findByRole("combobox"), "e2");
    expect(carregar).toHaveBeenLastCalledWith(expect.objectContaining({ equipeId: "e2" }));
  });

  it("corretor vê só os próprios números, sem ranking", async () => {
    const meu = { ...painel, equipes: [], corretores: [painel.corretores[1]], total: { atual: painel.corretores[1].atual, anterior: painel.corretores[1].anterior } };
    render(<DesempenhoPage cargo="corretor" carregar={vi.fn().mockResolvedValue(meu)} />);
    expect(await screen.findByRole("heading", { name: "Meu desempenho" })).toBeInTheDocument();
    expect(await screen.findByText("R$ 180 mil")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /Ranking/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("mostra o erro da API", async () => {
    render(<DesempenhoPage cargo="gerente" carregar={vi.fn().mockRejectedValue(new Error("Você não tem acesso a essa equipe."))} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Você não tem acesso a essa equipe.");
  });

  it("diretor sem equipe na diretoria vê o que fazer, não um filtro vazio", async () => {
    const vazio = { ...painel, equipes: [], corretores: [] };
    render(<DesempenhoPage cargo="diretor" carregar={vi.fn().mockResolvedValue(vazio)} />);
    expect(await screen.findByText(/Nenhuma equipe na sua diretoria ainda/)).toBeInTheDocument();
  });
});
