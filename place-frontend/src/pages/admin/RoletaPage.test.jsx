import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter, Outlet, Route, Routes } from "react-router-dom";
import RoletaPage from "./RoletaPage";

const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Recife" }).format(new Date());
const painel = {
  dia: hoje,
  horario: { situacao: "distribuindo", reservaAberta: true, mensagem: "Lista principal fechada. Lista de reserva aberta até as 10h05." },
  iniciada: { em: `${hoje}T12:05:00Z`, automatica: true },
  chegadas: [
    { corretorId: "c1", nome: "Ana Reis", ordem: 1, chegouEm: `${hoje}T11:30:00Z`, apto: true, reserva: false, recebidos: 2 },
    { corretorId: "c2", nome: "Bruno Lima", ordem: 2, chegouEm: `${hoje}T12:20:00Z`, apto: true, reserva: true, recebidos: 0 },
    { corretorId: "c3", nome: "Carla Melo", ordem: 3, chegouEm: `${hoje}T13:10:00Z`, apto: false, reserva: true, recebidos: 0, depoisDas10: true, podeLiberar: false, quemLibera: "o gerente Rui Paz" },
    { corretorId: "c5", nome: "Eva Sá", ordem: 4, chegouEm: `${hoje}T11:40:00Z`, apto: false, reserva: false, recebidos: 0 },
  ],
  faltam: [{ id: "c4", nome: "Diego Alves" }],
  aguardando: [],
  entreguesHoje: 2,
};

vi.mock("@/services/roleta", () => ({
  carregarRoletaHoje: vi.fn(() => Promise.resolve(painel)),
  marcarChegada: vi.fn(), definirApto: vi.fn(), removerChegada: vi.fn(), iniciarRoleta: vi.fn(), distribuirAgora: vi.fn(),
}));

function abrir() {
  render(
    <MemoryRouter initialEntries={["/recepcao"]}>
      <Routes>
        <Route element={<Outlet context={{ user: { cargo: "recepcao" } }} />}>
          <Route path="/recepcao" element={<RoletaPage />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe("Roleta do dia: listas da recepção", () => {
  it("mostra as três situações de quem chegou", async () => {
    abrir();
    const lista = (await screen.findByRole("heading", { name: "Lista de chegada" })).closest("article");
    const [ana, bruno, carla] = within(lista).getAllByRole("listitem");
    expect(within(ana).getByText("Principal")).toBeInTheDocument();
    expect(within(bruno).getByText("Reserva")).toBeInTheDocument();
    expect(within(carla).getByText("Fora")).toBeInTheDocument();
  });

  it("quem chegou depois das 10h: a recepção vê quem libera e não consegue liberar", async () => {
    abrir();
    const lista = (await screen.findByRole("heading", { name: "Lista de chegada" })).closest("article");
    const [, , carla, eva] = within(lista).getAllByRole("listitem");
    expect(within(carla).getByText("Quem libera: o gerente Rui Paz")).toBeInTheDocument();
    expect(within(carla).getByRole("button", { name: "Não apto" })).toBeDisabled();
    // Chegou cedo e foi tirada: a recepção põe de volta.
    expect(within(eva).getByRole("button", { name: "Não apto" })).toBeEnabled();
  });

  it("das 9h15 às 10h05 a recepção lança a reserva, e a hora do toque não aparece", async () => {
    abrir();
    expect(await screen.findByRole("button", { name: "Reserva" })).toBeInTheDocument();
    expect(screen.getByText("Lista de reserva até 10h05. Toque nos nomes na ordem do caderno.")).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/Chegou às/); // hora exata só com o check-in pela internet
  });
});
