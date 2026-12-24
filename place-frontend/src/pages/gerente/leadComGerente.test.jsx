import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { LeadsDoTime } from "./GerenteLeadsPage";

// Corretor desativado e ninguém da equipe com foco no empreendimento: o lead fica com o gerente.
const comGerente = {
  id: "l1", nome: "Carla Souza", telefone: "81999998888", status: "novo", criadoEm: "2026-12-01T12:00:00Z",
  empreendimento: { id: "e1", nome: "Araçá Prime" }, corretor: null, atendidoAntes: true, comGerente: true,
};
const doCorretor = { ...comGerente, id: "l2", nome: "Davi Melo", criadoEm: "2026-12-20T12:00:00Z", corretor: { id: "c1", nome: "Bruno Lima" }, comGerente: false };
vi.mock("@/services/empreendimentos", () => ({ listarEmpreendimentos: vi.fn().mockResolvedValue([]) }));
const membros = [{ id: "c1", nome: "Bruno Lima", ativo: true }, { id: "c2", nome: "Ana Reis", ativo: true }];

describe("lead que ficou com o gerente", () => {
  it("aparece primeiro, com aviso, e o gerente escolhe o corretor", async () => {
    const reatribuir = vi.fn().mockResolvedValue({ ...comGerente, corretor: { id: "c2", nome: "Ana Reis" }, comGerente: false });
    const atualizarLead = vi.fn();
    render(
      <MemoryRouter>
        <LeadsDoTime membros={membros} leads={[doCorretor, comGerente]} carregando={false} erro="" atualizarLead={atualizarLead}
          reatribuir={reatribuir} titulo="Leads" descricao={() => ""} />
      </MemoryRouter>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("1 lead está com você para distribuir");
    const [primeiro] = screen.getAllByRole("listitem");
    expect(within(primeiro).getByText("Carla Souza")).toBeInTheDocument();
    expect(within(primeiro).getByText("Com você para distribuir")).toBeInTheDocument();

    const user = userEvent.setup();
    await user.selectOptions(within(primeiro).getByRole("combobox", { name: "Reatribuir Carla Souza" }), "c2");
    await user.click(within(primeiro).getByRole("button", { name: "Confirmar" }));
    expect(reatribuir).toHaveBeenCalledWith("l1", "c2");
    expect(atualizarLead).toHaveBeenCalled();
  });

  it("lead já convertido em cliente não oferece passar para outro corretor", async () => {
    const convertido = { ...doCorretor, status: "convertido" };
    render(
      <MemoryRouter>
        <LeadsDoTime membros={membros} leads={[convertido]} carregando={false} erro="" atualizarLead={vi.fn()}
          reatribuir={vi.fn()} titulo="Leads" descricao={() => ""} />
      </MemoryRouter>,
    );
    await userEvent.setup().click(screen.getByRole("button", { name: "Davi Melo" }));
    expect(screen.getByRole("dialog", { name: "Ficha de Davi Melo" })).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Reatribuir Davi Melo" })).not.toBeInTheDocument();
  });

  it("para o diretor, o aviso fala da diretoria", () => {
    render(
      <MemoryRouter>
        <LeadsDoTime membros={membros} leads={[comGerente]} carregando={false} erro="" atualizarLead={vi.fn()}
          reatribuir={vi.fn()} escopo="diretoria" titulo="Leads" descricao={() => ""} />
      </MemoryRouter>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("1 lead está com você para distribuir: nenhum corretor da diretoria com foco");
    expect(screen.getByRole("combobox", { name: "Reatribuir Carla Souza" })).toBeInTheDocument();
  });

  it("lead que vai sair da lista do corretor vem antes dos outros, com o prazo", () => {
    const parado = { ...doCorretor, id: "l3", nome: "Elisa Nunes", status: "em_atendimento", criadoEm: "2026-11-01T12:00:00Z", vaiAoPainelEm: "2026-12-24T23:01:00Z" };
    render(
      <MemoryRouter>
        <LeadsDoTime membros={membros} leads={[doCorretor, parado]} carregando={false} erro="" atualizarLead={vi.fn()} reatribuir={vi.fn()} titulo="Leads" descricao={() => ""} />
      </MemoryRouter>,
    );
    const [primeiro] = screen.getAllByRole("listitem");
    expect(within(primeiro).getByText("Elisa Nunes")).toBeInTheDocument();
    expect(within(primeiro).getByText(/^Sem contato, vai para o painel /)).toBeInTheDocument();
  });
});
