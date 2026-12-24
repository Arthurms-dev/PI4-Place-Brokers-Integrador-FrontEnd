export const ROLE_HOME = {
  admin: "/admin/painel",
  gerente: "/gerente",
  corretor: "/corretor",
  viabilizador: "/viabilizador",
  rh: "/rh",
  recepcao: "/recepcao",
  diretor: "/diretor",
  cadastro: "/cadastro",
};

/** Fase 2: só aparece no `npm run dev`. Para liberar no site publicado, trocar por `true`. */
export const SIMULADOR_LIBERADO = import.meta.env.DEV;

export const AREAS = {
  corretor: {
    home: "/corretor",
    items: [
      { label: "Início", href: "/corretor", icon: "home", end: true },
      { grupo: "Atendimento", label: "Meus leads", href: "/corretor/leads", icon: "users", match: ["/corretor/clientes"] },
      { grupo: "Atendimento", label: "Painel de leads", href: "/corretor/painel", icon: "clock" },
      { grupo: "Atendimento", label: "Agenda", href: "/corretor/agenda", icon: "calendar" },
      { grupo: "Imóveis e vendas", label: "Empreendimentos", href: "/corretor/empreendimentos", icon: "building", match: ["/corretor/mapa", "/corretor/books"] },
      ...(SIMULADOR_LIBERADO ? [{ grupo: "Imóveis e vendas", label: "Simulador", href: "/corretor/simulador", icon: "calculator" }] : []),
      { grupo: "Imóveis e vendas", label: "Vendas", href: "/corretor/vendas", icon: "chart" },
      { grupo: "Você", label: "Meu desempenho", href: "/corretor/desempenho", icon: "trendingUp" },
      { grupo: "Você", label: "Treinamento", href: "/corretor/treinamento", icon: "star" },
      { grupo: "Você", label: "Configurações", href: "/corretor/configuracoes", icon: "settings" },
    ],
    // Barra de baixo no celular (cargo com até 3 telas usa o próprio menu).
    atalhos: [
      { label: "Início", href: "/corretor", icon: "home", end: true },
      { label: "Leads", href: "/corretor/leads", icon: "users" },
      { label: "Agenda", href: "/corretor/agenda", icon: "calendar" },
      SIMULADOR_LIBERADO
        ? { label: "Simular", href: "/corretor/simulador", icon: "calculator" }
        : { label: "Vendas", href: "/corretor/vendas", icon: "chart" },
    ],
  },

  gerente: {
    home: "/gerente",
    items: [
      { label: "Início", href: "/gerente", icon: "home", end: true },
      { grupo: "Atendimento", label: "Leads", href: "/gerente/leads", icon: "users" },
      { grupo: "Atendimento", label: "Agenda", href: "/gerente/agendamentos", icon: "calendar" },
      { grupo: "Atendimento", label: "Base para campanha", href: "/gerente/bases", icon: "book" },
      { grupo: "Equipe", label: "Minha equipe", href: "/gerente/equipe", icon: "team" },
      { grupo: "Equipe", label: "Focos da equipe", href: "/gerente/focos", icon: "list" },
      { grupo: "Equipe", label: "Desempenho", href: "/gerente/desempenho", icon: "trendingUp" },
      { grupo: "Imóveis e vendas", label: "Empreendimentos", href: "/gerente/empreendimentos", icon: "building", match: ["/gerente/books"] },
      { grupo: "Imóveis e vendas", label: "Vendas", href: "/gerente/vendas", icon: "chart" },
      { grupo: "Você", label: "Treinamento", href: "/gerente/treinamento", icon: "star" },
      { grupo: "Você", label: "Configurações", href: "/gerente/configuracoes", icon: "settings" },
    ],
    atalhos: [
      { label: "Início", href: "/gerente", icon: "home", end: true },
      { label: "Leads", href: "/gerente/leads", icon: "users" },
      { label: "Agenda", href: "/gerente/agendamentos", icon: "calendar" },
      { label: "Equipe", href: "/gerente/equipe", icon: "team" },
    ],
  },

  viabilizador: {
    home: "/viabilizador",
    items: [
      { label: "Início", href: "/viabilizador", icon: "home", end: true },
      { label: "Meus produtos", href: "/viabilizador/produtos", icon: "building" },
      { label: "Books e Tabelas", href: "/viabilizador/books", icon: "book" },
      { label: "Oportunidades", href: "/viabilizador/oportunidades", icon: "activity" },
      { label: "Configurações", href: "/viabilizador/configuracoes", icon: "settings" },
    ],
    atalhos: [
      { label: "Início", href: "/viabilizador", icon: "home", end: true },
      { label: "Produtos", href: "/viabilizador/produtos", icon: "building" },
      { label: "Books", href: "/viabilizador/books", icon: "book" },
      { label: "Procura", href: "/viabilizador/oportunidades", icon: "activity" },
    ],
  },

  // Cargos internos criados pelo admin (divisão de cargos de 17/11/2026).
  rh: {
    home: "/rh",
    items: [
      { label: "Candidaturas", href: "/rh", icon: "users", end: true },
      { label: "Vagas", href: "/rh/vagas", icon: "list" },
      { label: "Configurações", href: "/rh/configuracoes", icon: "settings" },
    ],
  },

  recepcao: {
    home: "/recepcao",
    items: [
      { label: "Roleta do dia", href: "/recepcao", icon: "refresh", end: true },
      { label: "Configurações", href: "/recepcao/configuracoes", icon: "settings" },
    ],
  },

  diretor: {
    home: "/diretor",
    items: [
      { label: "Indicadores", href: "/diretor", icon: "dashboard", end: true },
      { grupo: "Atendimento", label: "Leads", href: "/diretor/leads", icon: "users" },
      { grupo: "Atendimento", label: "Painel de leads", href: "/diretor/painel", icon: "clock" },
      { grupo: "Atendimento", label: "Base para campanha", href: "/diretor/bases", icon: "book" },
      { grupo: "Diretoria", label: "Minha diretoria", href: "/diretor/diretoria", icon: "team" },
      { grupo: "Diretoria", label: "Vendas", href: "/diretor/vendas", icon: "chart" },
      { grupo: "Diretoria", label: "Desempenho", href: "/diretor/desempenho", icon: "trendingUp" },
      { grupo: "Você", label: "Configurações", href: "/diretor/configuracoes", icon: "settings" },
    ],
    atalhos: [
      { label: "Números", href: "/diretor", icon: "dashboard", end: true },
      { label: "Leads", href: "/diretor/leads", icon: "users" },
      { label: "Equipes", href: "/diretor/diretoria", icon: "team" },
      { label: "Vendas", href: "/diretor/vendas", icon: "chart" },
    ],
  },

  cadastro: {
    home: "/cadastro",
    items: [
      { label: "Empreendimentos", href: "/cadastro", icon: "building", end: true },
      { label: "Configurações", href: "/cadastro/configuracoes", icon: "settings" },
    ],
  },
};
