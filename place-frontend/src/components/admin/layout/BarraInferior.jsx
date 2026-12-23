import { Link, useLocation } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";

/** Celular: as telas mais usadas ao alcance do polegar. O resto fica em "Menu". */
export function BarraInferior({ atalhos, menuOpen, onMenuToggle }) {
  const { pathname } = useLocation();
  const item = "flex h-full flex-1 flex-col items-center justify-center gap-1 text-xs font-medium";
  return (
    <nav aria-label="Atalhos" className="fixed inset-x-0 bottom-0 z-20 flex h-[4.25rem] border-t border-line bg-side px-1 pb-[env(safe-area-inset-bottom)] lg:hidden">
      {atalhos.map((a) => {
        const ativo = a.end ? pathname === a.href : pathname.startsWith(a.href);
        return (
          <Link key={a.href} to={a.href} aria-current={ativo ? "page" : undefined} className={`${item} ${ativo ? "text-gold" : "text-ink-2"}`}>
            <Icon name={a.icon} className="size-6" /> {a.label}
          </Link>
        );
      })}
      <button type="button" onClick={onMenuToggle} aria-expanded={menuOpen} aria-controls="admin-sidebar" className={`${item} text-ink-2`}>
        <Icon name="menu" className="size-6" /> Menu
      </button>
    </nav>
  );
}
