import { expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LeadAtividades } from "./LeadAtividades";
import { registrarAtividade } from "@/services/leadAtividades";

vi.mock("@/services/leadAtividades", () => ({ registrarAtividade: vi.fn(), listarAtividades: vi.fn() }));

it("ligação pede para dizer se falou com o cliente; observação não", async () => {
  registrarAtividade.mockImplementation(async (leadId, d) => ({ id: "t1", criadoEm: new Date().toISOString(), ...d }));
  render(<LeadAtividades leadId="l1" listar={vi.fn().mockResolvedValue([])} />);
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Resumo do atendimento"), "Caiu na caixa postal");
  const salvar = screen.getByRole("button", { name: "Registrar atendimento" });
  expect(salvar).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Não consegui falar" }));
  await user.click(salvar);
  expect(registrarAtividade).toHaveBeenCalledWith("l1", expect.objectContaining({ tipo: "ligacao", resultado: "nao_atendeu" }));
  expect(await screen.findByText(/Sem resposta/)).toBeInTheDocument();

  await user.selectOptions(screen.getByLabelText("Tipo de atividade"), "observacao");
  expect(screen.queryByRole("button", { name: "Falei com o cliente" })).toBeNull();
});
