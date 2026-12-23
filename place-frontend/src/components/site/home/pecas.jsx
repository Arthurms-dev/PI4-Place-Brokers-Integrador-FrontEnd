import { Icon } from "@/components/ui/Icon";

export function Foto({ p, className = "", sizes = "(min-width: 768px) 360px, 90vw" }) {
  if (!p.image) {
    return (
      <div
        className={`relative grid place-items-center overflow-hidden bg-card-2 ${className}`}
      >
        <Icon name="building" className="size-10 text-gold/40" />
        <span className="absolute bottom-3 left-1/2 -translate-x-1/2 text-sm text-ink-3">
          Foto em breve
        </span>
      </div>
    );
  }

  const temMiniatura = Boolean(p.miniatura) && p.miniatura !== p.image;

  return (
    <img
      src={temMiniatura ? p.miniatura : p.image}
      srcSet={temMiniatura ? `${p.miniatura} 640w, ${p.image} 1600w` : undefined}
      sizes={temMiniatura ? sizes : undefined}
      alt={p.title}
      loading="lazy"
      decoding="async"
      className={className}
    />
  );
}

const COR_ETAPA = {
  Pronto: "bg-white text-[#0b7a4f]",
  "Em obras": "bg-white text-[#0b203b]",
  "Lançamento": "bg-white text-[#0b203b]",
};

const SEGMENTO_CURTO = {
  mcmv: "Minha Casa Minha Vida",
  medio_padrao: "Médio padrão",
  alto_padrao: "Alto padrão",
  litoral: "Litoral",
};

export function Etiquetas({ p, comSegmento = false, tamanho = "text-sm" }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <span className={`rounded-md px-2.5 py-1 ring-1 ring-[#0b203b]/10 ${tamanho} font-semibold ${COR_ETAPA[p.tag] ?? "bg-[#08152b]/80 text-[#f3c47a]"}`}>
        {p.tag === "Pronto" ? "Pronto para morar" : p.tag}
      </span>
      {comSegmento && p.segmento && (
        <span className={`rounded-md bg-[#08152b]/85 px-2.5 py-1 ${tamanho} font-semibold text-white`}>
          {SEGMENTO_CURTO[p.segmento]}
        </span>
      )}
      {!p.disponivel && <span className={`rounded-md bg-danger px-2.5 py-1 ${tamanho} font-medium text-white`}>Esgotado</span>}
    </div>
  );
}

export function Ficha({ p, className = "" }) {
  const partes = [p.quartosTexto, p.suitesTexto, p.tipoTexto, p.vagasTexto, p.area].filter(Boolean);
  return partes.length ? <p className={`text-sm text-ink-2 ${className}`}>{partes.join(", ")}</p> : null;
}