import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./Icon";

/** Ficha que abre à direita (tela cheia no celular). Esc e o fundo fecham. `foto`: faixa no topo. */
export function Ficha({ rotulo, foto, titulo, detalhe, selo, onFechar, children }) {
  const fechar = useRef(null);
  const aoFechar = useRef(onFechar);
  aoFechar.current = onFechar;
  useEffect(() => {
    const antes = document.activeElement;
    fechar.current?.focus();
    const aoTeclar = (e) => e.key === "Escape" && aoFechar.current();
    document.addEventListener("keydown", aoTeclar);
    const rolagem = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", aoTeclar);
      document.body.style.overflow = rolagem;
      if (antes?.isConnected) antes.focus?.();
    };
  }, []);

  // Sai da lista e vai para a raiz da área: dentro de um bloco com animação, "fixed" ficaria preso a ele.
  return createPortal(
    <>
      <button type="button" aria-label="Fechar ficha" tabIndex={-1} onClick={onFechar} className="animate-fade-in fixed inset-0 z-40 m-0 cursor-default bg-black/60" />
      <aside role="dialog" aria-modal="true" aria-label={rotulo} className="animate-slide-left fixed inset-y-0 right-0 z-50 m-0 flex w-full max-w-[30rem] flex-col overflow-y-auto overscroll-contain bg-side pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl shadow-black/60 sm:border-l sm:border-line">
        <header className={foto ? "relative isolate flex min-h-44 shrink-0 items-end p-5" : "relative flex shrink-0 items-start p-5 pb-4"}>
          {foto && <img src={foto} alt="" className="absolute inset-0 -z-10 size-full object-cover" />}
          {foto && <span className="absolute inset-0 -z-10 bg-gradient-to-t from-side via-side/70 to-side/20" aria-hidden="true" />}
          <div className="min-w-0 pr-14">
            {selo}
            <h2 className="mt-1.5 text-[1.375rem] font-bold leading-tight tracking-tight">{titulo}</h2>
            {detalhe && <p className="mt-1 text-sm text-ink-2">{detalhe}</p>}
          </div>
          <button ref={fechar} type="button" onClick={onFechar} aria-label="Fechar" className="absolute right-4 top-4 grid size-11 place-items-center rounded-full bg-black/45 text-white backdrop-blur transition-colors hover:bg-black/70">
            <Icon name="x" className="size-5" />
          </button>
        </header>
        <div className="space-y-5 px-5 pt-1">{children}</div>
      </aside>
    </>,
    document.querySelector(".pb-workspace") ?? document.body,
  );
}

/** Bloco com título dentro da ficha. */
export function ParteDaFicha({ titulo, children }) {
  return (
    <section className="border-t border-line-soft pt-4">
      <h3 className="mb-3 text-[0.9375rem] font-semibold">{titulo}</h3>
      {children}
    </section>
  );
}
