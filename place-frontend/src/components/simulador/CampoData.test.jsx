import { expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CampoData } from "./CampoData";

it("põe as barras sozinha, aceita data real e recusa a que não existe", async () => {
  const onChange = vi.fn();
  render(<CampoData valor="" onChange={onChange} aria-label="Nascimento" />);
  const campo = screen.getByRole("textbox", { name: "Nascimento" });
  const user = userEvent.setup();
  await user.type(campo, "15031990");
  expect(campo).toHaveValue("15/03/1990");
  expect(onChange).toHaveBeenLastCalledWith("1990-03-15");
  await user.clear(campo);
  await user.type(campo, "31021990");
  expect(onChange).toHaveBeenLastCalledWith("");
});
