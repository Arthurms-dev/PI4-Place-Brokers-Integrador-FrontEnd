import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { agruparCidades, empilhar, temPontoExato } from "@/lib/mapaPlace";
import { separarPorFaixa } from "@/lib/quantoCabe";
import AcessoExclusivo from "./AcessoExclusivo";
import MapaPlace from "./MapaPlace";
import QuantoCabe from "./QuantoCabe";
import SiteFooter from "../SiteFooter";

const itensDe = (contagem) =>
  Object.entries(contagem).flatMap(([cidade, n]) => Array.from({ length: n }, (_, i) => ({ id: `${cidade}-${i}`, cidade, uf: "PE" })));

// Mesmas contagens do catálogo real em 24/11/2026: 12 cidades, 7 delas com 1 empreendimento.
const CATALOGO = {
  Recife: 23, Paulista: 13, "Jaboatão dos Guararapes": 7, "São Lourenço da Mata": 3, Caruaru: 2,
  Ipojuca: 1, Gravatá: 1, Igarassu: 1, Camaragibe: 1, Olinda: 1, Tamandaré: 1, "Abreu e Lima": 1,
};

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe("Cidades da home", () => {
  it("ordena por quantidade e, no empate, em ordem alfabética", () => {
    const nomes = agruparCidades(itensDe(CATALOGO)).map((g) => g.cidade);
    expect(nomes.slice(0, 7)).toEqual(["Recife", "Paulista", "Jaboatão dos Guararapes", "São Lourenço da Mata", "Caruaru", "Abreu e Lima", "Camaragibe"]);
  });

  it("só marca no mapa quem tem o ponto exato", () => {
    expect(temPontoExato({ lat: -8.1, lng: -34.9 })).toBe(true);
    expect(temPontoExato({ lat: -8.1, lng: -34.9, localAproximado: true })).toBe(false);
    expect(temPontoExato({ lat: null, lng: null })).toBe(false);
  });

  it("os nomes das cidades não ficam um em cima do outro nem saem do quadro", () => {
    const y = empilhar([10, 12, 14, 490], 46, 500);
    y.slice(1).forEach((v, k) => expect(v - y[k]).toBeGreaterThanOrEqual(46));
    expect(y[0]).toBeGreaterThanOrEqual(23);
    expect(y.at(-1)).toBeLessThanOrEqual(477);
  });

  it("abre a cidade, avisa quem não tem ponto exato, leva para a lista e volta", () => {
    const onVerNaLista = vi.fn();
    const itens = itensDe(CATALOGO).map((i) => ({ ...i, title: `Imóvel ${i.id}`, localAproximado: true, lat: -8, lng: -35 }));
    render(<MemoryRouter><MapaPlace itens={itens} onVerNaLista={onVerNaLista} /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: /Olinda/ }));
    expect(screen.getByRole("heading", { name: "Olinda" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Todo o litoral/ })).toHaveFocus();
    expect(screen.getByRole("link", { name: /Imóvel Olinda-0.*Endereço com o corretor/ })).toHaveAttribute("href", "/imoveis/Olinda-0");
    fireEvent.click(screen.getByRole("button", { name: "Ver na lista" }));
    expect(onVerNaLista).toHaveBeenCalledWith("Olinda");
    fireEvent.click(screen.getByRole("button", { name: /Todo o litoral/ }));
    expect(screen.queryByRole("heading", { name: "Olinda" })).toBeNull();
    expect(screen.getByRole("button", { name: /Olinda/ })).toHaveFocus();
  });
});

describe("Área do comprador", () => {
  it("quem ainda não se cadastrou não vê a faixa curta", () => {
    render(<MemoryRouter><AcessoExclusivo opcoes={[]} /></MemoryRouter>);
    expect(screen.queryByRole("heading", { name: "Acesso liberado", level: 2 })).toBeNull();
  });

  it("quem já chegou cadastrado ganha a faixa curta (a seção inteira fica só no PC)", () => {
    window.localStorage.setItem("pb_acesso_exclusivo", "1");
    const { container } = render(<MemoryRouter><AcessoExclusivo opcoes={[]} /></MemoryRouter>);
    expect(screen.getByRole("heading", { name: "Acesso liberado", level: 2 })).toBeInTheDocument();
    expect(container.querySelector("#acesso-exclusivo")).toHaveClass("max-sm:hidden");
  });
});

describe("Quanto cabe no seu bolso", () => {
  const itens = [
    { id: "1", title: "Um", segmento: "mcmv", parcelaMin: 499, precoMin: 248000 },
    { id: "2", title: "Dois", segmento: "mcmv", parcelaMin: 599, precoMin: 260000 },
    { id: "3", title: "Três", segmento: "mcmv", parcelaMin: 699, precoMin: 260000 },
    { id: "4", title: "Quatro", segmento: "mcmv", parcelaMin: 699, precoMin: 260000 },
    { id: "5", title: "Cinco", segmento: "litoral", precoMin: 420000 },
  ];

  it("cada imóvel entra em uma faixa só", () => {
    const ids = separarPorFaixa(itens, "mcmv").flatMap((f) => f.itens.map((i) => i.id));
    expect(ids).toEqual(["1", "2", "3", "4"]);
  });

  it("arrastar a régua muda quantos cabem, e o botão leva o valor escolhido", () => {
    const onVer = vi.fn();
    render(<MemoryRouter><QuantoCabe itens={itens} onVer={onVer} /></MemoryRouter>);
    const regua = screen.getByRole("slider", { name: "Parcela que cabe no mês" });
    fireEvent.change(regua, { target: { value: "0" } });
    expect(regua).toHaveAttribute("aria-valuetext", "até R$ 499 por mês, 1 imóvel");
    fireEvent.change(regua, { target: { value: regua.max } });
    fireEvent.click(screen.getByRole("button", { name: "Ver os 4 imóveis" }));
    expect(onVer).toHaveBeenCalledWith(expect.objectContaining({ segmento: "mcmv" }));
  });

  it("perfil com poucos imóveis mostra cada um com nome, sem régua", () => {
    render(<MemoryRouter><QuantoCabe itens={itens} onVer={() => {}} /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Litoral" }));
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.getByRole("link", { name: /Cinco/ })).toHaveAttribute("href", "/imoveis/5");
  });
});

describe("Rodapé no celular", () => {
  it("abre e fecha os grupos de links com um toque", () => {
    render(<MemoryRouter><SiteFooter /></MemoryRouter>);
    const navegue = screen.getByRole("button", { name: "Navegue" });
    expect(navegue).toHaveAttribute("aria-expanded", "false");
    const grupo = document.getElementById(navegue.getAttribute("aria-controls"));
    expect(grupo).toHaveClass("max-sm:hidden");
    fireEvent.click(navegue);
    expect(navegue).toHaveAttribute("aria-expanded", "true");
    expect(grupo).not.toHaveClass("max-sm:hidden");
  });
});
