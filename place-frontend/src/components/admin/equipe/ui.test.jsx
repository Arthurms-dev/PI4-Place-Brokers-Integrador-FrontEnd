// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { Folha } from "./ui";

it("a janela abre fora do bloco que a chamou, para não ficar atrás das barras do celular", () => {
  render(<div data-testid="bloco"><Folha titulo="Nova vaga" onClose={vi.fn()}>formulário</Folha></div>);
  expect(screen.getByTestId("bloco")).not.toContainElement(screen.getByRole("dialog", { name: "Nova vaga" }));
});
