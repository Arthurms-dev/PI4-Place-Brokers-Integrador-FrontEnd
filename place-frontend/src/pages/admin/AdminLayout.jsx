import { Navigate, Outlet } from "react-router-dom";
import "@/styles/adminEffects.css";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import { useUsuarioAtual } from "@/hooks/useUsuarioAtual";
import { ROLE_HOME } from "@/lib/areas";
import { comContador, useCandidaturasNovas } from "@/hooks/useCandidaturasNovas";

// Menu em grupos (revisão de 21/12/2026): os números juntos no topo, o dia a dia comercial no meio.
const MENU = [
  { grupo: "Visão geral", label: "Início", href: "/admin/painel", icon: "home" },
  { grupo: "Visão geral", label: "Indicadores", href: "/admin/dashboard", icon: "dashboard" },
  { grupo: "Visão geral", label: "Relatórios", href: "/admin/relatorios", icon: "trendingUp" },
  { grupo: "Comercial", label: "Leads", href: "/admin/leads", icon: "users" },
  { grupo: "Comercial", label: "Painel de leads", href: "/admin/painel-leads", icon: "clock" },
  { grupo: "Comercial", label: "Roleta do dia", href: "/admin/roleta", icon: "refresh" },
  { grupo: "Comercial", label: "Clientes", href: "/admin/clientes", icon: "user" },
  { grupo: "Comercial", label: "Agendamentos", href: "/admin/agendamentos", icon: "calendar" },
  { grupo: "Comercial", label: "Vendas", href: "/admin/vendas", icon: "chart" },
  { grupo: "Cadastros", label: "Empreendimentos", href: "/admin/imoveis", icon: "building" },
  { grupo: "Cadastros", label: "Equipe", href: "/admin/equipe", icon: "team" },
  { grupo: "Cadastros", label: "Trabalhe conosco", href: "/admin/rh", icon: "userPlus" },
  { grupo: "Conta", label: "Configurações", href: "/admin/configuracoes", icon: "settings" },
];

// Barra de baixo no celular.
const ATALHOS = [
  { label: "Início", href: "/admin/painel", icon: "home" },
  { label: "Leads", href: "/admin/leads", icon: "users" },
  { label: "Agenda", href: "/admin/agendamentos", icon: "calendar" },
  { label: "Vendas", href: "/admin/vendas", icon: "chart" },
];

export default function AdminLayout() {
  const { data: user, loading } = useUsuarioAtual();
  const novas = useCandidaturasNovas(user?.cargo === "admin");

  if (loading) {
    return <div className="grid min-h-screen place-items-center text-ink-2">Carregando…</div>;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (user.cargo !== "admin") return <Navigate to={ROLE_HOME[user.cargo] ?? "/acesso-negado"} replace />;

  return (
    <AdminShell user={user} items={comContador(MENU, "/admin/rh", novas)} home="/admin/painel" promo={null} atalhos={ATALHOS}>
      <Outlet context={{ user }} />
    </AdminShell>
  );
}
