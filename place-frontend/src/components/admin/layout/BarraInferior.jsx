import { Link, useLocation } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";

/** Celular: as telas mais usadas ao alcance do polegar. O resto fica em "Menu". */
export function BarraInferior({ atalhos, menuOpen, onMenuToggle }) {
  const { pathname } = useLocation();
  const item = "pb-atalho relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors";
  return (
    <nav aria-label="Atalhos" className="pb-barra-inferior fixed inset-x-0 bottom-0 z-20 flex border-t border-line lg:hidden">
      {atalhos.map((a) => {
        const ativo = a.end ? pathname === a.href : pathname === a.href || pathname.startsWith(`${a.href}/`);
        return (
          <Link key={a.href} to={a.href} aria-current={ativo ? "page" : undefined} className={`${item} ${ativo ? "text-gold" : "text-ink-2"}`}>
            <Icon name={a.icon} className="size-5.5" />
            <span className="max-w-full truncate px-0.5">{a.label}</span>
            {a.badge > 0 && (
              <span aria-label={`${a.badge} ${a.badge === 1 ? "nova" : "novas"}`} className="absolute left-1/2 top-1.5 ml-1.5 min-w-4.5 rounded-full bg-gold px-1 text-center text-xs font-bold leading-4.5 text-[#1a1408]">
                {a.badge > 99 ? "99+" : a.badge}
              </span>
            )}
          </Link>
        );
      })}
      {onMenuToggle && (
        <button type="button" onClick={onMenuToggle} aria-expanded={menuOpen} aria-controls="admin-sidebar" className={`${item} text-ink-2`}>
          <Icon name="menu" className="size-5.5" /> Menu
        </button>
      )}
    </nav>
  );
}
