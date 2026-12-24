import { NumeroVivo } from "@/components/simulador/NumeroVivo";
import { porcento } from "@/lib/simulador/texto";

const APAGADA = "#142a4b";
const ALTURA = 360;
const LARGURA = 160;
const TOPO = 34; // onde começa o 10º andar
const ANDAR = 28;

/** Prédio de 10 andares com 10 janelas cada: 1 janela = 1%, 1 andar = 10%. */
export function Predio({ corDa, descricao, className = "" }) {
  return (
    <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} width={LARGURA} height={ALTURA} className={className} role={descricao ? "img" : undefined} aria-label={descricao} aria-hidden={descricao ? undefined : true}>
      <path d="M62 0h2v14h-2zM56 14h48v10H56z" fill="#0b1d38" />
      <rect y="24" width={LARGURA} height={ALTURA - 24} fill="#0b1d38" />
      <path d={`M0 24h${LARGURA}v3H0z`} fill="#33517d" />
      {Array.from({ length: 100 }, (_, n) => {
        const cor = corDa(n);
        return (
          <rect key={n} x={7 + (n % 10) * 14.8} y={TOPO + (9 - Math.floor(n / 10)) * ANDAR} width="11" height="18" rx="1"
            fill={cor ?? APAGADA} style={{ transitionDelay: `${(n % 10) * 18}ms`, animationDelay: `${Math.floor(n / 10) * 80 + (n % 10) * 14}ms` }} className="sim-acende transition-[fill] duration-300" />
        );
      })}
      {Array.from({ length: 10 }, (_, a) => <rect key={a} y={TOPO + a * ANDAR + 21} width={LARGURA} height="2" fill="#1c3459" />)}
      <path d={`M58 ${ALTURA}v-32h44v32z`} fill="#f3c47a" />
      <path d={`M79 ${ALTURA}v-32h2v32zM48 ${ALTURA - 36}h64v4H48z`} fill="#0a1a33" />
    </svg>
  );
}

/** Quem paga cada andar do imóvel, com o valor ligado à parte do prédio. */
export function PredioDoValor({ partes, total }) {
  let soma = 0;
  const fatias = partes.map((p) => {
    const de = (soma / total) * 100;
    soma += p.valor;
    return { ...p, de, ate: (soma / total) * 100 };
  });
  const corDa = (n) => (fatias.find((f) => n < Math.round(f.ate)) ?? fatias.at(-1)).cor;

  // Cada legenda fica na altura da sua fatia; as fatias finas empurram a de baixo para não encostar.
  // Com cinco fatias a porcentagem sai, para as legendas não ficarem coladas.
  const comPorcento = fatias.length < 5;
  let anterior = -Infinity;
  const legendas = [...fatias].reverse().map((f) => {
    const meio = TOPO + 10 * ANDAR * (1 - (f.de + f.ate) / 200);
    anterior = Math.max(meio, anterior + (comPorcento ? 72 : 58), 30);
    return { ...f, meio, y: anterior };
  });

  return (
    <div className="relative" style={{ height: ALTURA, width: LARGURA + 158 }}>
      <Predio corDa={corDa} className="absolute bottom-0 left-0" descricao={fatias.map((f) => `${f.rotulo}: ${porcento((f.valor / total) * 100)}`).join(", ")} />
      <svg width="30" height={ALTURA} className="absolute top-0" style={{ left: LARGURA }} aria-hidden="true">
        {legendas.map((l) => <path key={l.id} d={`M0 ${l.meio}h8L20 ${l.y}h10`} fill="none" stroke={l.cor} strokeWidth="1.5" className="transition-[d] duration-300" />)}
      </svg>
      <ul>
        {legendas.map((l) => (
          <li key={l.id} className="absolute w-32 -translate-y-1/2 transition-[top] duration-300" style={{ top: l.y, left: LARGURA + 34 }}>
            <p className="text-sm leading-tight text-[#dfe7f4]">{l.rotulo}</p>
            <p className="text-[0.9375rem] font-bold leading-tight tabular-nums text-white"><NumeroVivo valor={l.valor} /></p>
            {comPorcento && <p className="text-xs tabular-nums text-[#c3cee0]">{porcento((l.valor / total) * 100)}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}
