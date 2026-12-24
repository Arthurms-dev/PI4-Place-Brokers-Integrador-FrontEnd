import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { LeadsDoTime } from "./GerenteLeadsPage";
import { avisosDaRoleta } from "@/lib/roleta";

// Cliente que volta e corretor desativado: o lead volta para a roleta marcado "já foi atendido antes".
const lead = {
  id: "l1", nome: "Carla Souza", telefone: "81999998888", status: "novo", criadoEm: "2026-11-16T22:41:55Z",
  empreendimento: null, corretor: { id: "c1", nome: "Bruno Lima" }, atendidoAntes: true,
};
vi.mock("@/services/empreendimentos", () => ({ listarEmpreendimentos: vi.fn().mockResolvedValue([]) }));
const membros = [{ id: "c1", nome: "Bruno Lima", ativo: true }];

function abrir(props = {}) {
  render(
    <MemoryRouter>
      <LeadsDoTime membros={membros} leads={[lead]} carregando={false} erro="" atualizarLead={() => {}} titulo="Leads" descricao={() => ""} {...props} />
    </MemoryRouter>,
  );
}

describe("lead que já foi atendido antes", () => {
  it("gerente vê o selo e o histórico, só para leitura", async () => {
    const historico = vi.fn().mockResolvedValue([
      { id: "a1", tipo: "observacao", descricao: "Voltou para a roleta: Ana Reis foi desativado.", criadoEm: "2026-12-18T12:00:00Z" },
    ]);
    abrir({ historico });
    await userEvent.setup().click(screen.getByRole("button", { name: "Carla Souza" }));
    expect(screen.getByText("Já foi atendido antes")).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("button", { name: "Ver histórico" }));
    expect(await screen.findByText("Voltou para a roleta: Ana Reis foi desativado.")).toBeInTheDocument();
    expect(historico).toHaveBeenCalledWith("l1");
    expect(screen.queryByRole("button", { name: "Registrar atendimento" })).not.toBeInTheDocument();
  });

  it("sem carregador de histórico (tela do diretor) não mostra o botão", async () => {
    abrir();
    await userEvent.setup().click(screen.getByRole("button", { name: "Carla Souza" }));
    expect(screen.queryByRole("button", { name: "Ver histórico" })).not.toBeInTheDocument();
  });

  it("Roleta do dia conta o tempo de quando o lead voltou para a roleta", () => {
    const agora = new Date("2026-12-18T15:00:00Z").getTime();
    const painel = {
      horario: { situacao: "distribuindo" },
      aguardando: [{ nome: "Carla", criadoEm: "2026-12-01T12:00:00Z", naRoletaDesde: new Date(agora - 5 * 60000).toISOString() }],
    };
    expect(avisosDaRoleta(painel, agora)).toEqual([]);
  });
});
