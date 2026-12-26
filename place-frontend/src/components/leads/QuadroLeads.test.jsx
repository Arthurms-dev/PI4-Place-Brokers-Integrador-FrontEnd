// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { QuadroLeads } from "./QuadroLeads";
import { quadroDeLeads } from "@/lib/etapasLead";

const lead = { id: "l1", nome: "Ana Teste", telefone: "81900000001", status: "em_atendimento", etapas: ["interesse"] };
const dataTransfer = { setData: vi.fn(), effectAllowed: "" };

it("o cartão mostra o telefone e só anda para a frente", () => {
  const onMover = vi.fn();
  render(<QuadroLeads colunas={quadroDeLeads([{ lead, situacao: { texto: "Sem retorno marcado" } }])} onMover={onMover} />);
  const coluna = (nome) => screen.getByRole("region", { name: nome });
  const cartao = within(coluna("Com interesse")).getByRole("listitem");
  expect(within(cartao).getByText("(81) 90000-0001")).toBeTruthy();

  fireEvent.dragStart(cartao, { dataTransfer });
  fireEvent.drop(coluna("Conversando"), { dataTransfer });
  expect(onMover).not.toHaveBeenCalled();

  fireEvent.dragStart(cartao, { dataTransfer });
  fireEvent.drop(coluna("Documentos"), { dataTransfer });
  expect(onMover).toHaveBeenCalledWith(lead, "documentos");
});
