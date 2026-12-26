import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import SimuladorPage from "./SimuladorPage";

vi.mock("@/services/empreendimentos", () => ({
  listarEmpreendimentos: vi.fn().mockResolvedValue([
    { id: 7, nome: "Residencial Teste", cidade: "Recife", segmento: "mcmv", preco_min: "220000.00" },
    { id: 8, nome: "Residencial Vizinho", cidade: "Recife", segmento: "mcmv", preco_min: "210000.00" },
    { id: 9, nome: "Edifício Alto", cidade: "Recife", segmento: "alto_padrao", preco_min: "600000.00", status: "obras", previsao_entrega: "2028-06-01" },
  ]),
}));

const abrir = (endereco = "/corretor/simulador") => render(<MemoryRouter initialEntries={[endereco]}><SimuladorPage /></MemoryRouter>);
const limpo = (s) => s.replace(/\s/g, " ");
const temTexto = (t) => expect(limpo(document.body.textContent)).toContain(t);

const abrirParte = (u, nome) => u.click(screen.getByRole("button", { name: nome }));

async function responder(u, { nascimento = "10012001", financiamento = "Não", renda = "310000" } = {}) {
  await u.type(screen.getByLabelText("Renda bruta da família"), renda);
  const data = screen.getByLabelText("Data de nascimento");
  await u.type(data, nascimento);
  for (const [grupo, opcao] of [
    [/Tem 3 anos/, "Sim"], [/Quem entra/, "Família ou dupla"], [/Já recebeu/, "Não"], [/Já tem imóvel/, "Não"], [/Já tem financiamento/, financiamento],
  ]) {
    await u.click(within(screen.getByRole("group", { name: grupo })).getByLabelText(opcao));
  }
  await u.click(screen.getByRole("button", { name: /Simular/ }));
}

describe("simulador do corretor", () => {
  beforeEach(() => {
    window.scrollTo = vi.fn();
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 23, 12) });
    return () => vi.useRealTimers();
  });

  it("vindo do lead, traz o empreendimento e simula; Price e Morar Bem mudam a entrada", async () => {
    const u = userEvent.setup();
    abrir("/corretor/simulador?empreendimento=7");
    expect(await screen.findByDisplayValue("Residencial Teste")).toBeInTheDocument();
    expect(limpo(screen.getByLabelText(/Valor do imóvel/).value)).toBe("R$ 220.000,00");

    await responder(u);
    temTexto("R$ 6.873,00");
    temTexto("Simulação estimada. O valor final depende da análise da Caixa.");

    await u.click(screen.getByRole("button", { name: /Prestação fixa/ }));
    temTexto("R$ 887,98");
    expect(limpo(screen.getByLabelText("Entrada").value)).toBe("R$ 37.127,00");

    expect(screen.queryByRole("checkbox", { name: /Morar Bem/ })).toBeNull(); // fechado, mostra só o valor
    await abrirParte(u, /Como fechar a entrada/);
    await u.click(screen.getByRole("checkbox", { name: /Morar Bem/ }));
    temTexto("Entrada a negociarR$ 17.127,00");
  });

  it("o FGTS sai da entrada e o que falta pode ser dividido", async () => {
    const u = userEvent.setup();
    abrir("/corretor/simulador?empreendimento=7");
    await screen.findByDisplayValue("Residencial Teste");
    await responder(u);
    await u.click(screen.getByRole("button", { name: /Prestação fixa/ }));
    await u.type(screen.getByLabelText(/^FGTS/), "712700");
    fireEvent.change(screen.getByLabelText("Dividir com a construtora"), { target: { value: "30" } });
    temTexto("Falta para a entradaR$ 30.000,00");
    temTexto("30 vezes de R$ 1.000,00");
  });

  it("mostra a renda que falta e, se o cliente pagar, soma a documentação", async () => {
    const u = userEvent.setup();
    abrir("/corretor/simulador?empreendimento=7");
    await screen.findByDisplayValue("Residencial Teste");
    await responder(u);
    temTexto("Com renda de R$");
    await abrirParte(u, /Como fechar a entrada/);
    expect(screen.getByRole("button", { name: "Construtora" })).toHaveAttribute("aria-pressed", "true");
    expect(document.body.textContent).not.toContain("Com a documentação");
    await u.click(screen.getByRole("button", { name: "Comprador" }));
    temTexto("Com a documentação");
    expect(limpo(screen.getByLabelText("Custo da documentação").value)).toMatch(/^R\$ \d\.\d{3},\d{2}$/);
  });

  it("troca para outro imóvel que cabe sem perder as respostas", async () => {
    const u = userEvent.setup();
    abrir("/corretor/simulador?empreendimento=7");
    await screen.findByDisplayValue("Residencial Teste");
    await responder(u);
    await u.click(screen.getByRole("button", { name: /Residencial Vizinho/ }));
    temTexto("Residencial Vizinho, Recife");
    expect(screen.getByRole("button", { name: /Residencial Teste/ })).toBeInTheDocument();
  });

  it("avisa o que falta responder", async () => {
    const u = userEvent.setup();
    abrir();
    await u.click(screen.getByRole("button", { name: /Simular/ }));
    expect(screen.getByText("Informe a renda.")).toBeInTheDocument();
    expect(screen.getAllByText("Escolha uma opção.")).toHaveLength(5);
  });

  it("fora do Minha Casa, Minha Vida, mostra Pró-Cotista e SBPE", async () => {
    const u = userEvent.setup();
    abrir("/corretor/simulador?empreendimento=9");
    await screen.findByDisplayValue("Edifício Alto");
    await responder(u, { renda: "3000000" });
    expect(screen.getByRole("button", { name: /Minha Casa, Minha Vida.*Renda acima de/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /^Pró-Cotista/ })).toHaveAttribute("aria-pressed", "true");
    expect(document.body.textContent).not.toMatch(/durante a obra/i); // isso o corretor fala na mesa
    expect(screen.getByLabelText(/Nome do cliente/)).toBeInTheDocument();

    await u.click(screen.getByRole("button", { name: /^SBPE/ }));
    temTexto("11,49% ao ano");
    expect(limpo(screen.getByLabelText("Entrada").value)).toBe("R$ 60.000,00");
    await u.click(screen.getByRole("button", { name: "Outro banco" }));
    expect(limpo(screen.getByLabelText("Entrada").value)).toBe("R$ 120.000,00");
    await u.click(screen.getByRole("button", { name: /Prestação fixa/ }));
    temTexto("360 meses");
    await u.clear(screen.getByLabelText("Juros do banco ao ano"));
    await u.type(screen.getByLabelText("Juros do banco ao ano"), "1150");
    temTexto("11,50% ao ano");
  });

  it("explica por que não dá e deixa voltar com as respostas", async () => {
    const u = userEvent.setup();
    abrir("/corretor/simulador?empreendimento=7");
    await screen.findByDisplayValue("Residencial Teste");
    await responder(u, { nascimento: "10012012" });
    temTexto("Não dá para simular este caso");
    await u.click(screen.getByRole("button", { name: "Editar respostas" }));
    expect(limpo(screen.getByLabelText("Renda bruta da família").value)).toBe("R$ 3.100,00");
  });

  it("quem já tem financiamento fica só com o SBPE", async () => {
    const u = userEvent.setup();
    abrir("/corretor/simulador?empreendimento=7");
    await screen.findByDisplayValue("Residencial Teste");
    await responder(u, { financiamento: "Sim" });
    expect(screen.getByRole("button", { name: /^SBPE/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getAllByText("Já tem financiamento ativo")).toHaveLength(2);
    expect(screen.queryByLabelText(/^FGTS/)).toBeNull();
  });

  it("comprador acima de 60 anos também vê as parcelas, em qualquer seguro", async () => {
    const u = userEvent.setup();
    abrir("/corretor/simulador?empreendimento=7");
    await screen.findByDisplayValue("Residencial Teste");
    await responder(u, { nascimento: "10051960" });
    await abrirParte(u, /Parcela ano a ano/);
    for (const seguro of [/Seguro A/, /Seguro B/, /Seguro C/]) {
      await u.click(screen.getByRole("button", { name: seguro }));
      expect(screen.getByRole("button", { name: /Ver as \d+ parcelas/ })).toBeInTheDocument();
    }
  });

  it("não guarda nada do cliente no navegador", async () => {
    const u = userEvent.setup();
    localStorage.clear();
    sessionStorage.clear();
    abrir("/corretor/simulador?empreendimento=7");
    await screen.findByDisplayValue("Residencial Teste");
    await responder(u);
    expect(localStorage.length + sessionStorage.length).toBe(0);
  });
});
