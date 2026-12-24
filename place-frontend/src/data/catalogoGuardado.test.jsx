import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";

const listar = vi.fn();
vi.mock("@/services/empreendimentos", async (original) => ({ ...(await original()), listarEmpreendimentos: (...a) => listar(...a) }));

const CHAVE = "pb_catalogo_v1";
const guardar = (quando) => window.localStorage.setItem(CHAVE, JSON.stringify({ quando, itens: [{ id: "1", title: "Guardado" }] }));

async function montar() {
  vi.resetModules();
  const { useEmpreendimentosPublicos } = await import("./empreendimentosPublicos");
  function Lista() {
    const { itens, carregando } = useEmpreendimentosPublicos();
    return <p>{carregando ? "carregando" : itens.map((i) => i.title).join(", ")}</p>;
  }
  render(<Lista />);
}

beforeEach(() => { listar.mockReset(); });
afterEach(() => { cleanup(); window.localStorage.clear(); });

describe("catálogo guardado no navegador", () => {
  it("quem volta vê a lista guardada na hora e depois a da API, que fica guardada", async () => {
    guardar(Date.now());
    listar.mockResolvedValue([{ id: "2", nome: "Da API", cidade: "Recife", uf: "PE", publicado: true }, { id: "3", nome: "Rascunho", publicado: false }]);
    await montar();
    expect(screen.getByText("Guardado")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Da API")).toBeInTheDocument());
    const salvo = window.localStorage.getItem(CHAVE);
    expect(salvo).toContain("Da API");
    expect(salvo).not.toContain("Rascunho");
  });

  it("lista guardada há mais de 3 dias não aparece", async () => {
    guardar(Date.now() - 4 * 24 * 60 * 60 * 1000);
    listar.mockReturnValue(new Promise(() => {}));
    await montar();
    expect(screen.getByText("carregando")).toBeInTheDocument();
  });
});
