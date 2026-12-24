import { expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { BuscaGeral } from "./BuscaGeral";

vi.mock("@/services/meusLeads", () => ({
  listarMeusLeads: vi.fn().mockResolvedValue([{ id: "l1", nome: "Beto Teste", telefone: "81900000001", status: "novo" }]),
  listarClientes: vi.fn().mockResolvedValue([]),
}));
vi.mock("@/services/empreendimentos", () => ({ listarEmpreendimentos: vi.fn().mockResolvedValue([]) }));

const Onde = () => { const { pathname, search } = useLocation(); return <p>{pathname + search}</p>; };

it("acha o lead pelo nome e Enter abre a ficha dele", async () => {
  render(
    <MemoryRouter initialEntries={["/corretor"]}>
      <BuscaGeral cargo="corretor" items={[]} onFechar={() => {}} />
      <Routes><Route path="*" element={<Onde />} /></Routes>
    </MemoryRouter>,
  );
  const user = userEvent.setup();
  await user.type(screen.getByRole("combobox"), "beto");
  expect(await screen.findByRole("option", { name: /Beto Teste/ })).toBeInTheDocument();
  await user.keyboard("{Enter}");
  expect(screen.getByText("/corretor/leads?lead=l1")).toBeInTheDocument();
});
