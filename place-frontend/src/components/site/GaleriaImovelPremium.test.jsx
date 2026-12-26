import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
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

  it("pelo botão a foto troca no lugar, na hora; com o dedo, o contador acompanha", () => {
    render(<GaleriaImovelPremium imagens={imagens} titulo="X" />);
    fireEvent.click(screen.getByLabelText("Próxima foto"));
    expect(screen.getByText("2 / 4")).toBeInTheDocument();
    expect(Element.prototype.scrollTo).toHaveBeenLastCalledWith({ left: 400, behavior: "instant" });

    const trilho = document.querySelector('[aria-label^="Galeria do empreendimento"]');
    trilho.scrollLeft = 800;
    fireEvent.scroll(trilho);
    expect(screen.getByText("3 / 4")).toBeInTheDocument();
  });

  it("as fotos do lado são as duas seguintes, sem repetir a grande", () => {
    render(<GaleriaImovelPremium imagens={imagens} titulo="X" />);
    const lado = () => screen.getAllByLabelText(/^Ampliar foto \d/).map((b) => b.getAttribute("aria-label"));
    expect(lado()).toEqual(["Ampliar foto 2", "Ampliar foto 3"]);
    fireEvent.click(screen.getByLabelText("Próxima foto"));
    fireEvent.click(screen.getByLabelText("Próxima foto"));
    expect(lado()).toEqual(["Ampliar foto 4", "Ampliar foto 1"]);
  });

  it("a faixa usa a miniatura; se ela não existir, usa a foto grande", () => {
    render(<GaleriaImovelPremium imagens={imagens} titulo="X" />);
    const img = screen.getByLabelText("Ver foto 3: foto 3").querySelector("img");
    expect(img).toHaveAttribute("src", "/f3-256.webp");
    fireEvent.error(img);
    expect(img).toHaveAttribute("src", "/f3.webp");
  });

  it("no modo ampliado a foto anterior fica até a nova carregar", () => {
    render(<GaleriaImovelPremium imagens={imagens} titulo="X" />);
    fireEvent.click(screen.getByLabelText("Ampliar foto selecionada"));
    const foto = (n) => screen.getByRole("dialog").querySelector(`img[src="/f${n}.webp"]`);
    expect(foto(1).className).toContain("opacity-0");
    fireEvent.load(foto(1));
    expect(foto(1).className).toContain("opacity-100");

    fireEvent.click(screen.getByText("Próxima →"));
    expect(foto(1).className).toContain("opacity-100");
    fireEvent.load(foto(2));
    expect(foto(2).className).toContain("opacity-100");
    expect(foto(1).className).toContain("opacity-0");
  });
});
