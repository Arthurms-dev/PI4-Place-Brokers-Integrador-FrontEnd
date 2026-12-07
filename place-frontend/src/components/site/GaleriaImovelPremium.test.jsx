import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import GaleriaImovelPremium from "./GaleriaImovelPremium";

const imagens = [1, 2, 3, 4].map((n) => ({ src: `/f${n}.webp`, alt: `foto ${n}` }));

describe("Galeria do empreendimento", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Element.prototype.scrollTo = vi.fn();
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(400);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("carrega já a foto atual e as vizinhas; o resto fica lazy", () => {
    render(<GaleriaImovelPremium imagens={imagens} titulo="X" />);
    const fotos = [1, 2, 3, 4].map((n) => screen.getByAltText(`foto ${n}`));
    expect(fotos.map((f) => f.getAttribute("loading"))).toEqual(["eager", "eager", "lazy", "lazy"]);
  });

  it("a foto aparece com fade quando termina de carregar", () => {
    render(<GaleriaImovelPremium imagens={imagens} titulo="X" />);
    const foto = screen.getByAltText("foto 1");
    expect(foto.className).toContain("opacity-0");
    fireEvent.load(foto);
    expect(foto.className).toContain("opacity-100");
  });

  it("a rolagem animada pelo botão não devolve o contador para a foto anterior", () => {
    render(<GaleriaImovelPremium imagens={imagens} titulo="X" />);
    fireEvent.click(screen.getByLabelText("Próxima foto"));
    expect(screen.getByText("2 / 4")).toBeInTheDocument();

    const trilho = document.querySelector('[aria-label^="Galeria do empreendimento"]');
    trilho.scrollLeft = 50;
    fireEvent.scroll(trilho);
    expect(screen.getByText("2 / 4")).toBeInTheDocument();

    act(() => { vi.advanceTimersByTime(800); });
    trilho.scrollLeft = 800;
    fireEvent.scroll(trilho);
    expect(screen.getByText("3 / 4")).toBeInTheDocument();
  });

  it("no modo ampliado a foto nova entra com fade", () => {
    render(<GaleriaImovelPremium imagens={imagens} titulo="X" />);
    fireEvent.click(screen.getByLabelText("Ampliar foto selecionada"));
    const dialogo = screen.getByRole("dialog");
    expect(dialogo.querySelector("img").className).toContain("opacity-0");
    fireEvent.load(dialogo.querySelector("img"));
    expect(dialogo.querySelector("img").className).toContain("opacity-100");

    fireEvent.click(screen.getByText("Próxima →"));
    expect(screen.getByRole("dialog").querySelector("img").className).toContain("opacity-0");
  });
});
