import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { SinoLeads } from "@/components/leads/SinoLeads";
import { BuscaGeral } from "./BuscaGeral";
import { authService } from "@/services/authService";

export function Topbar({ user, home = "/admin", items = [] }) {
  const [perfilAberto, setPerfilAberto] = useState(false);
  const { pathname } = useLocation();
  const secao = items.flatMap((item) => [item.href, ...(item.match ?? [])].map((href) => ({ href, label: item.label }))).sort((a, b) => b.href.length - a.href.length).find((c) => pathname === c.href || pathname.startsWith(`${c.href}/`))?.label ?? "Painel";
  // No celular a busca vira um botão de lupa.
  const [buscaAberta, setBuscaAberta] = useState(false);

  function sair() {
    authService.logout();
    window.location.href = "/login";
  }

  return (
    <header className="pb-topbar sticky top-0 z-10 flex h-[76px] items-center gap-4 border-b border-line-soft bg-page/95 px-4 backdrop-blur-xl sm:gap-6 sm:px-6 lg:px-8">
      {/* No celular o menu fica na barra de baixo; aqui em cima, a marca. */}
      <Link to={home} aria-label="Place Brokers - início" className="flex min-h-11 shrink-0 items-center lg:hidden">
        <Logo className="h-10" />
      </Link>

      <div className="hidden min-w-0 flex-col lg:flex">
        <span className="truncate text-[0.9375rem] font-semibold text-ink">{secao}</span>
      </div>

      <button
        type="button"
        onClick={() => setBuscaAberta((v) => !v)}
        aria-label={buscaAberta ? "Fechar busca" : "Buscar"}
        aria-expanded={buscaAberta}
        className="ml-auto grid size-11 shrink-0 place-items-center rounded-lg border border-line text-ink-2 sm:hidden"
      >
        <Icon name={buscaAberta ? "x" : "search"} className="size-4.5" />
      </button>

      <BuscaGeral cargo={user?.cargo} items={items} aberta={buscaAberta} onFechar={() => setBuscaAberta(false)} />

      <div className="flex items-center gap-2 sm:gap-4">
        <Link to="/" aria-label="Ver site público da Place Brokers"
          className="hidden h-11 shrink-0 items-center gap-2 rounded-lg border border-line px-3 text-xs font-medium text-ink-2 transition-colors hover:border-gold/50 hover:text-gold md:inline-flex">
          <Icon name="home" className="size-4" /> Ver site
        </Link>
        {user?.cargo === "corretor" && <SinoLeads />}
        {Number(user?.unreadNotifications) > 0 && (
          <span role="status" title="Notificações não lidas" className="flex items-center gap-1.5 text-xs text-gold">
            <Icon name="bell" className="size-4" /> {user.unreadNotifications}
            <span className="sr-only">notificações não lidas</span>
          </span>
        )}

        <div className="relative border-l border-line-soft pl-3 sm:pl-4">
          <button
            type="button"
            onClick={() => setPerfilAberto((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={perfilAberto}
            className="pb-account-button flex min-h-11 min-w-11 items-center justify-center gap-3 rounded-xl px-1 py-1 transition-colors hover:bg-white/5"
          >
            <Avatar name={user.name} src={user.avatarUrl} />
            <span className="sr-only">Abrir menu da conta</span>
            <div className="hidden text-left sm:block">
              <div className="text-sm font-medium">{user.name}</div>
              <div className="text-xs text-ink-3">{user.role}</div>
            </div>
            <Icon name="chevronDown" className="hidden size-3.5 sm:block" />
          </button>

          {perfilAberto && (
            <>
              <button
                type="button"
                aria-label="Fechar menu de perfil"
                onClick={() => setPerfilAberto(false)}
                className="fixed inset-0 z-20"
              />
              <div className="absolute right-0 top-full z-30 mt-2 w-48 overflow-hidden rounded-lg border border-line bg-card shadow-lg">
                <Link
                  to={`/${home.split("/")[1]}/perfil`}
                  onClick={() => setPerfilAberto(false)}
                  className="flex items-center gap-2.5 px-4 py-3 text-sm text-ink hover:bg-white/5"
                >
                  <Icon name="user" className="size-4" /> Ver perfil
                </Link>
                <Link
                  to="/"
                  onClick={() => setPerfilAberto(false)}
                  className="flex items-center gap-2.5 border-t border-line-soft px-4 py-3 text-sm text-ink hover:bg-white/5 md:hidden"
                >
                  <Icon name="home" className="size-4" />Ver site
                </Link>
                <button
                  type="button"
                  onClick={sair}
                  className="flex w-full items-center gap-2.5 border-t border-line-soft px-4 py-3 text-left text-sm text-danger hover:bg-white/5"
                >
                  <Icon name="arrowRight" className="size-4" /> Sair
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
