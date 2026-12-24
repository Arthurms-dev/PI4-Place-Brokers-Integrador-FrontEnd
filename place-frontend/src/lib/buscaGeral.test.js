import { describe, expect, it } from "vitest";
import { buscarNoPainel } from "./buscaGeral";

const dados = {
  telas: [{ label: "Vendas", href: "/x/vendas" }],
  leads: [
    { id: 1, nome: "Cláudia Teste", telefone: "81900001234", empreendimento: { nome: "Residencial Um" } },
    { id: 2, nome: null, telefone: null },
  ],
  clientes: [{ id: 9, nome: "Beto Teste", telefone: "(81) 90000-5678" }],
  imoveis: [{ id: 5, nome: "Residencial Um", bairro: "Janga", cidade: "Paulista" }],
};
const nomes = (termo) => buscarNoPainel(termo, dados).flatMap((g) => g.itens.map((i) => i.nome));

describe("busca do topo", () => {
  it("acha sem acento e separa por tipo", () => {
    expect(buscarNoPainel("claudia", dados)).toEqual([expect.objectContaining({ titulo: "Leads" })]);
    expect(buscarNoPainel("teste", dados).map((g) => g.titulo)).toEqual(["Leads", "Clientes"]);
  });
  it("acha pelo telefone com ou sem pontuação", () => {
    expect(nomes("90000-5678")).toEqual(["Beto Teste"]);
    expect(nomes("1234")).toEqual(["Cláudia Teste"]);
  });
  it("acha imóvel pelo bairro e tela pelo nome", () => {
    expect(nomes("janga")).toEqual(["Residencial Um"]);
    expect(nomes("vend")).toEqual(["Vendas"]);
  });
  it("uma letra só não busca nada", () => expect(nomes("a")).toEqual([]));
});
