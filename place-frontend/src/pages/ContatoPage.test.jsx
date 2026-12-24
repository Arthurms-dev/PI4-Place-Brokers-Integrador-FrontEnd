import { expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ContatoPage from "./ContatoPage";

vi.mock("@/data/empreendimentosPublicos", () => ({ useEmpreendimentosPublicos: () => ({ itens: [] }) }));
vi.mock("@/components/site/FormularioContato", () => ({ default: () => null }));
vi.mock("@/components/site/MiniMapa", () => ({ default: ({ lat, lng, titulo }) => <p>{`${titulo}: ${lat}, ${lng}`}</p> }));

it("mostra o escritório no mapa, no ponto exato", async () => {
  render(<MemoryRouter><ContatoPage /></MemoryRouter>);
  expect(await screen.findByText("Escritório da Place Brokers: -8.1217306, -34.8998458")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /Como chegar/ })).toHaveAttribute("href", expect.stringContaining("maps.app.goo.gl"));
});
