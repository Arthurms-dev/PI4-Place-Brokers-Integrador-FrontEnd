import { Navigate, Outlet } from "react-router-dom";
import "@/styles/adminEffects.css";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import { useUsuarioAtual } from "@/hooks/useUsuarioAtual";
import { ROLE_HOME } from "@/lib/areas";
import { comContador, useCandidaturasNovas } from "@/hooks/useCandidaturasNovas";

const MENU = [
  { label: "Início", href: "/admin/painel", icon: "home" },
  { label: "Indicadores", href: "/admin/dashboard", icon: "dashboard" },
  { label: "Empreendimentos", href: "/admin/imoveis", icon: "building" },
  { label: "Leads", href: "/admin/leads", icon: "users" },
  { label: "Roleta do dia", href: "/admin/roleta", icon: "refresh" },
  { label: "Clientes", href: "/admin/clientes", icon: "user" },
  { label: "Agendamentos", href: "/admin/agendamentos", icon: "calendar" },
  { label: "Vendas", href: "/admin/vendas", icon: "chart" },
  { label: "Relatórios", href: "/admin/relatorios", icon: "chart" },
  { label: "Desempenho", href: "/admin/desempenho", icon: "chart" },
  { label: "Equipe", href: "/admin/equipe", icon: "team" },
  { label: "Trabalhe conosco", href: "/admin/rh", icon: "userPlus" },
  { label: "Configurações", href: "/admin/configuracoes", icon: "settings" },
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
    <AdminShell user={user} items={comContador(MENU, "/admin/rh", novas)} home="/admin/painel" promo={null}>
      <Outlet context={{ user }} />
    </AdminShell>
  );
}
