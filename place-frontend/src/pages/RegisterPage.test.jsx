import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import RegisterPage from "./RegisterPage";

describe("Cadastro do corretor", () => {
  it("formata o WhatsApp enquanto digita e leva à política de privacidade", async () => {
    render(<MemoryRouter><RegisterPage /></MemoryRouter>);
    const zap = screen.getByLabelText(/WhatsApp/);
    await userEvent.type(zap, "81900000001");
    expect(zap).toHaveValue("(81) 90000-0001");
    expect(screen.getByRole("link", { name: "política de privacidade" })).toHaveAttribute("href", "/privacidade");
  });
});
