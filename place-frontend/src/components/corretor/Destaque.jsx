import { Link } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import { CenaRecife } from "@/components/simulador/CenaRecife";
import { linkLigar, linkWhatsApp } from "@/lib/atendimento";

const BOTAO = "inline-flex h-13 items-center justify-center gap-2.5 rounded-2xl px-6 text-base font-bold transition hover:brightness-110";

/**
 * O próximo passo do corretor, sobre a foto do imóvel em questão.
 * Sem foto (ou sem nada para fazer), fica a cidade desenhada.
 */
export function Destaque({ foto, situacao, urgente, titulo, detalhe, children }) {
  return (
    <section className="relative isolate overflow-hidden rounded-3xl bg-side">
      {foto ? <img src={foto} alt="" className="absolute inset-0 -z-10 size-full object-cover" /> : <CenaRecife className="absolute inset-x-0 top-0 -z-10 h-44 w-full lg:h-[108%]" />}
      <div className="absolute -inset-px -z-10 bg-linear-to-t from-[#081730] from-35% via-[#081730]/80 via-60% to-transparent lg:bg-linear-to-r lg:from-[#081730]/95 lg:from-20% lg:via-[#081730]/60 lg:to-transparent" />
      <div className={`flex ${foto ? "min-h-[25rem]" : "min-h-[21rem]"} flex-col justify-end p-5 sm:p-8 lg:min-h-[22rem] lg:max-w-[36rem] lg:justify-center`}>
        <p className={`text-[15px] font-semibold ${urgente ? "text-[#ff9d94]" : "text-gold"}`}>{situacao}</p>
        <h2 className="mt-1.5 text-[clamp(2.1rem,8vw,3rem)] font-bold leading-[1.05] tracking-tight text-white">{titulo}</h2>
        <p className="mt-2.5 text-base text-[#dfe7f4]">{detalhe}</p>
        <div className="mt-6 flex flex-wrap gap-3 max-sm:flex-col">{children}</div>
      </div>
    </section>
  );
}

export function BotoesDeContato({ nome, telefone, onContato }) {
  return (
    <>
      <a href={linkWhatsApp(telefone)} target="_blank" rel="noreferrer" onClick={() => onContato?.("whatsapp")} aria-label={`WhatsApp de ${nome}`} className={`${BOTAO} bg-[#25D366] text-[#06210f]`}>
        <Icon name="messageCircle" className="size-5" /> Chamar no WhatsApp
      </a>
      <a href={linkLigar(telefone)} onClick={() => onContato?.("ligacao")} aria-label={`Ligar para ${nome}`} className={`${BOTAO} bg-white text-[#0b203b]`}>
        <Icon name="phone" className="size-5" /> Ligar
      </a>
    </>
  );
}

export function BotaoDestaque({ to, children }) {
  return <Link to={to} className={`${BOTAO} bg-white text-[#0b203b]`}>{children}</Link>;
}
