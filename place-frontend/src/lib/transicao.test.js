import { afterEach, describe, expect, it, vi } from "vitest";
import { comTransicao } from "./transicao";

afterEach(() => {
  delete document.startViewTransition;
  document.body.innerHTML = "";
});

describe("transição de tela", () => {
  it("sem suporte no navegador, só troca a tela", () => {
    const atualizar = vi.fn();
    comTransicao(atualizar, { pronto: () => true });
    expect(atualizar).toHaveBeenCalledOnce();
  });

  it("passa o nome da origem para o destino e limpa no fim", async () => {
    document.body.innerHTML = "<i id='a'></i><i id='b'></i>";
    const [a, b] = [document.getElementById("a"), document.getElementById("b")];
    let durante;
    document.startViewTransition = (mudar) => {
      expect(document.documentElement.className).toBe("pb-abrindo");
      expect(a.style.viewTransitionName).toBe("pb-item");
      const feito = mudar().then(() => { durante = [a.style.viewTransitionName, b.style.viewTransitionName]; });
      return { ready: Promise.resolve(), finished: feito, updateCallbackDone: feito };
    };
    await comTransicao(() => {}, { nome: "pb-item", de: a, pronto: () => true, para: () => b, classe: "pb-abrindo" });
    expect(durante).toEqual(["", "pb-item"]);
    await Promise.resolve();
    await Promise.resolve();
    expect(b.style.viewTransitionName).toBe("");
    expect(document.documentElement.className).toBe("");
  });
});
