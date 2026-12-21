import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

// Roda o public/versao-nova.js com window, location e sessionStorage de mentira.
function carregar() {
  const codigo = readFileSync("public/versao-nova.js", "utf8");
  const ouvintes = [];
  const guardado = {};
  const janela = { addEventListener: (tipo, f) => tipo === "error" && ouvintes.push(f) };
  const local = { reload: vi.fn() };
  const sessao = { getItem: (k) => guardado[k] ?? null, setItem: (k, v) => { guardado[k] = v; } };
  new Function("window", "location", "sessionStorage", codigo)(janela, local, sessao);
  const falhar = (alvo) => ouvintes.forEach((f) => f({ target: alvo }));
  return { falhar, reload: local.reload };
}

describe("arquivo principal de versão antiga", () => {
  it("recarrega uma vez quando um arquivo de /assets/ não carrega, e não entra em loop", () => {
    const { falhar, reload } = carregar();
    falhar({ src: "https://site/assets/index-antigo.js" });
    falhar({ href: "https://site/assets/index-antigo.css" });
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("ignora falhas que não são do site (fontes, imagens externas)", () => {
    const { falhar, reload } = carregar();
    falhar({ src: "https://fonts.googleapis.com/css2" });
    falhar({});
    expect(reload).not.toHaveBeenCalled();
  });
});
