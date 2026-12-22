import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AvisoNotificacoes } from "./AvisoNotificacoes";
import { ativarNotificacoes, estadoNotificacoes } from "@/lib/notificacoes";

vi.mock("@/lib/notificacoes", () => ({
  ativarNotificacoes: vi.fn(),
  estadoNotificacoes: vi.fn(),
  chavePublica: vi.fn(async () => "chave"),
  precisaInstalarNoIOS: () => false,
  suportaNotificacoes: () => true,
}));

beforeEach(() => {
  localStorage.clear();
  ativarNotificacoes.mockReset().mockResolvedValue("ativo");
  estadoNotificacoes.mockReset().mockResolvedValue("pendente");
});
afterEach(cleanup);

it("mostra o texto do cargo e some depois de ativar", async () => {
  render(<AvisoNotificacoes usuarioId="admin1" titulo="Receba os avisos no celular" texto="Lead sem corretor." />);
  expect(await screen.findByText("Lead sem corretor.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Ativar avisos" }));
  await waitFor(() => expect(screen.queryByText("Receba os avisos no celular")).toBeNull());
  expect(ativarNotificacoes).toHaveBeenCalledWith("chave");
});

it("aparelho ligado por outra conta: quem entrou agora ainda pode ligar os seus", async () => {
  const { unmount } = render(<AvisoNotificacoes usuarioId="corretor1" />);
  fireEvent.click(await screen.findByRole("button", { name: "Ativar avisos" }));
  await waitFor(() => expect(screen.queryByRole("button")).toBeNull());
  unmount();
  estadoNotificacoes.mockResolvedValue("ativo");
  const outra = render(<AvisoNotificacoes usuarioId="admin1" />);
  expect(await screen.findByRole("button", { name: "Ativar avisos" })).toBeTruthy();
  outra.unmount();
  render(<AvisoNotificacoes usuarioId="corretor1" />);
  await waitFor(() => expect(estadoNotificacoes).toHaveBeenCalledTimes(3));
  expect(screen.queryByRole("button", { name: "Ativar avisos" })).toBeNull();
});

it("dispensar vale só para a conta que dispensou", async () => {
  const { unmount } = render(<AvisoNotificacoes usuarioId="corretor1" />);
  fireEvent.click(await screen.findByRole("button", { name: "Dispensar" }));
  expect(screen.queryByRole("button")).toBeNull();
  unmount();
  render(<AvisoNotificacoes usuarioId="admin1" />);
  expect(await screen.findByRole("button", { name: "Ativar avisos" })).toBeTruthy();
});
