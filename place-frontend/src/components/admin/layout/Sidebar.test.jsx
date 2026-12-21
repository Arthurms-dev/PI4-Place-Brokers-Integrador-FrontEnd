import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Sidebar } from "./Sidebar";

describe("menu lateral em grupos", () => {
  it("mostra o título quando o grupo muda e não repete", () => {
    const items = [
      { grupo: "Visão geral", label: "Início", href: "/a", icon: "home" },
      { grupo: "Visão geral", label: "Relatórios", href: "/b", icon: "chart" },
      { grupo: "Comercial", label: "Leads", href: "/c", icon: "users" },
    ];
    render(<MemoryRouter><Sidebar open={false} onClose={() => {}} items={items} promo={null} /></MemoryRouter>);
    expect(screen.getAllByText("Visão geral")).toHaveLength(1);
    expect(screen.getByText("Comercial")).toBeInTheDocument();
    expect(screen.queryByText("Navegação")).not.toBeInTheDocument();
    expect(screen.getAllByRole("link").map((l) => l.textContent)).toEqual(expect.arrayContaining(["Início", "Relatórios", "Leads"]));
  });

  it("menu sem grupos (outros cargos) continua com o título Navegação", () => {
    render(<MemoryRouter><Sidebar open={false} onClose={() => {}} items={[{ label: "Início", href: "/a", icon: "home" }]} promo={null} /></MemoryRouter>);
    expect(screen.getByText("Navegação")).toBeInTheDocument();
  });
});
