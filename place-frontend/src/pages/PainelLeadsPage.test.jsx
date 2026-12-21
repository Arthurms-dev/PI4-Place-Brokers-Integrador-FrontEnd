import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Outlet, Route, Routes } from "react-router-dom";
import PainelLeadsPage from "./PainelLeadsPage";
import { carregarPainelLeads, pegarLead, salvarLimitesPainel } from "@/services/painelLeads";

vi.mock("@/services/painelLeads", () => ({ carregarPainelLeads: vi.fn(), pegarLead: vi.fn(), salvarLimitesPainel: vi.fn() }));

const lead = (id, nome, extra = {}) => ({ id, empreendimento: { id: `e-${id}`, nome, bairro: "Janga", cidade: "Paulista", uf: "PE" }, paradoDesde: new Date(Date.now() - 4 * 24 * 3600 * 1000).toISOString(), publicadoEm: new Date().toISOString(), eraSeu: false, ...extra });
const painel = (extra = {}) => ({ leads: [lead("l1", "Mar Azul"), lead("l2", "Vila Sol", { eraSeu: true })], limites: { dia: 20, corretor: 2 }, pegosHoje: 0, ...extra });

function abrir(cargo = "corretor") {
  render(
    <MemoryRouter initialEntries={["/painel"]}>
      <Routes>
        <Route element={<Outlet context={{ user: { cargo } }} />}>
          <Route path="/painel" element={<PainelLeadsPage />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
  return userEvent.setup();
}

beforeEach(() => {
  vi.clearAllMocks();
  carregarPainelLeads.mockResolvedValue(painel());
});

describe("Painel de leads: corretor", () => {
  it("mostra empreendimento e tempo parado; o que era dele não tem botão", async () => {
    abrir();
    const [marAzul, vilaSol] = within(await screen.findByRole("region", { name: "Leads no painel" })).getAllByRole("listitem");
    expect(within(marAzul).getByText("Sem atendimento há 4 dias")).toBeInTheDocument();
    expect(within(marAzul).getByRole("button", { name: /^Peguei/ })).toBeEnabled();
    expect(within(vilaSol).getByText("Estava com você")).toBeInTheDocument();
    expect(within(vilaSol).queryByRole("button")).toBeNull();
    expect(screen.queryByText("Limites do painel")).toBeNull();
  });

  it("Peguei: o contato aparece e a cota do dia anda", async () => {
    pegarLead.mockResolvedValue({ id: "l1", nome: "Rita Alves", telefone: "81988887777", status: "em_atendimento", empreendimento: { nome: "Mar Azul" } });
    const user = abrir();
    const botao = await screen.findByRole("button", { name: /^Peguei/ });
    carregarPainelLeads.mockResolvedValue(painel({ leads: [], pegosHoje: 1 }));
    await user.click(botao);
    expect(pegarLead).toHaveBeenCalledWith("l1");
    const meus = await screen.findByRole("region", { name: "Leads que você pegou agora" });
    expect(within(meus).getByText("Rita Alves")).toBeInTheDocument();
    expect(within(meus).getByText("(81) 98888-7777")).toBeInTheDocument();
    expect(await screen.findByText("1 de 2")).toBeInTheDocument();
  });

  it("outro pegou antes: explica e tira o lead da lista", async () => {
    pegarLead.mockRejectedValue(Object.assign(new Error("Esse lead já foi pego."), { status: 409 }));
    const user = abrir();
    const botao = await screen.findByRole("button", { name: /^Peguei/ });
    carregarPainelLeads.mockResolvedValue(painel({ leads: [] }));
    await user.click(botao);
    expect(await screen.findByRole("alert")).toHaveTextContent("Esse lead já foi pego.");
    await waitFor(() => expect(screen.queryByText("Mar Azul")).toBeNull());
  });

  it("no limite do dia o botão fica bloqueado", async () => {
    carregarPainelLeads.mockResolvedValue(painel({ pegosHoje: 2 }));
    abrir();
    expect(await screen.findByRole("button", { name: /^Peguei/ })).toBeDisabled();
    expect(screen.getByText(/Você já pegou os 2 leads de hoje/)).toBeInTheDocument();
  });
});

describe("Painel de leads: diretor e admin", () => {
  it("vê a lista sem o botão e muda os limites", async () => {
    carregarPainelLeads.mockResolvedValue({ leads: [lead("l1", "Mar Azul", { eraSeu: undefined })], limites: { dia: 20, corretor: 2 } });
    salvarLimitesPainel.mockResolvedValue({ dia: 30, corretor: 2 });
    const user = abrir("diretor");
    const campo = await screen.findByLabelText("Leads publicados por dia");
    expect(screen.queryByRole("button", { name: /^Peguei/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Salvar limites" })).toBeDisabled();
    await user.clear(campo);
    await user.type(campo, "30");
    await user.click(screen.getByRole("button", { name: "Salvar limites" }));
    expect(salvarLimitesPainel).toHaveBeenCalledWith({ dia: 30, corretor: 2 });
    expect(await screen.findByText("Limites salvos.")).toBeInTheDocument();
  });

  it("mostra o erro do campo que a API recusou", async () => {
    salvarLimitesPainel.mockRejectedValue(Object.assign(new Error("Verifique os campos destacados."), { status: 400, fieldErrors: { dia: "Use um número de 1 a 500." } }));
    const user = abrir("admin");
    const campo = await screen.findByLabelText("Leads publicados por dia");
    await user.clear(campo);
    await user.type(campo, "900");
    await user.click(screen.getByRole("button", { name: "Salvar limites" }));
    expect(await screen.findByText("Use um número de 1 a 500.")).toBeInTheDocument();
  });
});
