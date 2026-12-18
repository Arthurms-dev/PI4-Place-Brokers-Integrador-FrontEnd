import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AceiteLead } from "./AceiteLead";
import { esperandoAceite, nomeDoLead, tempoParaAceite } from "@/lib/aceite";

// Aceite do lead da roleta em 10 minutos: o contato só aparece depois do aceite.
const agora = Date.now();
const lead = { id: "l1", nome: null, telefone: null, status: "novo", aceiteAte: new Date(agora + 9 * 60000 + 42000).toISOString(), empreendimento: { nome: "Mar Azul" } };

describe("aceite do lead", () => {
  it("contagem do prazo e nome escondido", () => {
    expect(tempoParaAceite("2026-12-18T13:10:00Z", "2026-12-18T13:00:18Z")).toEqual({ texto: "9:42", esgotado: false });
    expect(tempoParaAceite("2026-12-18T13:10:00Z", "2026-12-18T13:11:00Z")).toEqual({ texto: "0:00", esgotado: true });
    expect(esperandoAceite(lead)).toBe(true);
    expect(esperandoAceite({ ...lead, aceiteAte: null })).toBe(false);
    expect(nomeDoLead(lead)).toBe("Novo lead");
  });

  it("aceitar devolve o lead com o contato", async () => {
    const liberado = { ...lead, nome: "Rita Alves", telefone: "81988887777", status: "em_atendimento", aceiteAte: null };
    const aceitar = vi.fn().mockResolvedValue(liberado);
    const onAceito = vi.fn();
    render(<AceiteLead lead={lead} aceitar={aceitar} onAceito={onAceito} />);
    expect(screen.getByText("Aceite para ver nome e telefone do cliente.")).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("button", { name: /Aceitar lead/ }));
    expect(aceitar).toHaveBeenCalledWith("l1");
    expect(onAceito).toHaveBeenCalledWith(liberado);
  });

  it("prazo vencido e lead com outro corretor: sai da lista com a explicação", async () => {
    const aceitar = vi.fn().mockRejectedValue(Object.assign(new Error("O prazo para aceitar acabou."), { status: 409 }));
    const onPerdido = vi.fn();
    render(<AceiteLead lead={lead} aceitar={aceitar} onAceito={vi.fn()} onPerdido={onPerdido} />);
    await userEvent.setup().click(screen.getByRole("button", { name: /Aceitar lead/ }));
    expect(onPerdido).toHaveBeenCalledWith(lead, "O prazo para aceitar acabou.");
  });

  it("outro erro fica na tela para tentar de novo", async () => {
    const aceitar = vi.fn().mockRejectedValue(Object.assign(new Error("Sem conexão."), { status: 0 }));
    render(<AceiteLead lead={lead} aceitar={aceitar} onAceito={vi.fn()} onPerdido={vi.fn()} />);
    await userEvent.setup().click(screen.getByRole("button", { name: /Aceitar lead/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Sem conexão.");
  });
});
