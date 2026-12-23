import { Icon } from "@/components/ui/Icon";

/** Topo da ficha do lead: nome e situação sobre a foto do imóvel. */
export function TopoDaFicha({ foto, situacao, urgente, nome, detalhe, onVoltar }) {
  return (
    <header className="relative isolate flex min-h-60 flex-col justify-between p-5 sm:p-7">
      {foto && <img src={foto} alt="" className="absolute inset-0 -z-10 size-full object-cover" />}
      <div className={`absolute -inset-px -z-10 ${foto ? "bg-linear-to-t from-[#0d2040] from-5% via-[#0b1b36]/75 via-45% to-[#081730]/20" : "bg-card-2"}`} />
      <button type="button" onClick={onVoltar} className="inline-flex h-11 items-center gap-2 self-start rounded-full bg-[#081730]/80 pl-3 pr-4 text-[15px] font-semibold text-white lg:hidden">
        <Icon name="chevronLeft" className="size-5" /> Leads
      </button>
      <div className="mt-auto pt-10">
        <p className={`text-[15px] font-semibold ${urgente ? "text-[#ff9d94]" : "text-gold"}`}>{situacao}</p>
        <h2 className="mt-1 text-[2rem] font-bold leading-[1.1] tracking-tight text-white">{nome}</h2>
        <p className="mt-1.5 text-base text-[#dfe7f4]">{detalhe}</p>
      </div>
    </header>
  );
}
