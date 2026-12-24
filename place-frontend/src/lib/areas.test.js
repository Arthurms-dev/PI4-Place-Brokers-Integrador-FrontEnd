import { afterEach, describe, expect, it, vi } from "vitest";
import { AREAS, ROLE_HOME } from "./areas";
import { robots } from "./seo";

describe("divisão de cargos", () => {
  it.each(["rh", "recepcao", "diretor", "cadastro", "viabilizador"])("%s tem tela inicial e menu próprio", (cargo) => {
    expect(ROLE_HOME[cargo]).toBe(`/${cargo}`);
    expect(AREAS[cargo].home).toBe(`/${cargo}`);
    expect(AREAS[cargo].items.every((i) => i.href.startsWith(`/${cargo}`))).toBe(true);
    expect(robots("https://placebrokers.com.br")).toContain(`Disallow: /${cargo}`);
  });

  it("recepção só tem a roleta e as configurações", () => {
    expect(AREAS.recepcao.items.map((i) => i.label)).toEqual(["Roleta do dia", "Configurações"]);
  });
});

describe("simulador (fase 2)", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });

  it.each([[true, 1], [false, 0]])("com npm run dev = %s, aparece %s vez no menu e nos atalhos", async (dev, vezes) => {
    vi.resetModules();
    vi.stubEnv("DEV", dev);
    const { AREAS: areas } = await import("./areas");
    const conta = (lista) => lista.filter((i) => i.href === "/corretor/simulador").length;
    expect([conta(areas.corretor.items), conta(areas.corretor.atalhos), areas.corretor.atalhos.length]).toEqual([vezes, vezes, 4]);
  });
});
