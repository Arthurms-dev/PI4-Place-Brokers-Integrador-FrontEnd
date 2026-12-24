// Fundo do simulador: a cidade no fim da tarde, com rio, ponte e coqueiros. Só desenho, sem informação.

/** Prédios lado a lado, sempre iguais: o sorteio parte da mesma semente. */
function recorte(semente, largura, minimo, maximo, chao) {
  let n = semente;
  const sorteio = () => (n = (n * 9301 + 49297) % 233280) / 233280;
  const predios = [];
  for (let x = -10; x < 1210;) {
    const w = largura * (0.65 + sorteio() * 0.8);
    predios.push({ x, w, topo: chao - (minimo + sorteio() * (maximo - minimo)) });
    x += w + (sorteio() > 0.7 ? 5 : 0);
  }
  return predios;
}
const contorno = (predios, chao) => predios.map((p) => `M${p.x.toFixed(1)} ${chao}V${p.topo.toFixed(1)}h${p.w.toFixed(1)}V${chao}z`).join("");

const CHAO = 372;
const LONGE = contorno(recorte(11, 34, 60, 170, CHAO), CHAO);
const MEIO = contorno(recorte(47, 46, 40, 125, CHAO), CHAO);
const PERTO = recorte(83, 58, 24, 84, CHAO);
const JANELAS = PERTO.flatMap((p, i) =>
  [0, 1, 2, 3, 4, 5].filter((k) => (i * 7 + k * 5) % 4 === 0).map((k) => ({ x: p.x + 8 + (k % 3) * 14, y: p.topo + 9 + Math.floor(k / 3) * 13 })).filter((j) => j.x < p.x + p.w - 8 && j.y < CHAO - 8),
);
const ARCOS = Array.from({ length: 9 }, (_, i) => `M${30 + i * 62} 392v-10a25 17 0 0 1 50 0v10z`).join("");
const REFLEXOS = [[60, 404, 150], [320, 414, 90], [520, 403, 190], [760, 418, 120], [930, 405, 170], [180, 428, 110], [640, 432, 140], [1040, 430, 110]];

function Coqueiro({ x, y, escala, espelhado, parado }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${espelhado ? -escala : escala} ${escala})`} fill="none" stroke="#050f20" strokeLinecap="round">
      <g className={parado ? undefined : "sim-vento"} style={{ animationDelay: espelhado ? "-2.5s" : undefined }}>
      <path d="M0 0C4-46 1-92 17-134" strokeWidth="6" />
      <path d="M17-134C-4-154-31-150-45-128M17-134C2-163-22-173-46-166M17-134c4-27 25-42 48-38M17-134c21-14 46-7 56 15M17-134c17 2 32 19 33 41M17-134C2-129-13-113-15-92" strokeWidth="7" />
      </g>
    </g>
  );
}

/** `calma`: sem janelas acesas nem movimento, para textos e valores que ficam por cima da cidade. */
export function CenaRecife({ className = "", calma = false }) {
  return (
    <svg viewBox="0 0 1200 460" preserveAspectRatio="xMidYMax slice" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="sim-ceu" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#081730" />
          <stop offset=".45" stopColor="#143257" />
          <stop offset=".72" stopColor="#4d4f66" />
          <stop offset=".9" stopColor="#b97c4b" />
          <stop offset="1" stopColor="#e9ad5a" />
        </linearGradient>
        <linearGradient id="sim-rio" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5c4b52" />
          <stop offset=".35" stopColor="#1b3153" />
          <stop offset="1" stopColor="#0a1a33" />
        </linearGradient>
      </defs>
      <rect width="1200" height="380" fill="url(#sim-ceu)" />
      <path d={LONGE} fill="#2c4263" opacity=".75" />
      <path d={MEIO} fill="#1a3152" />
      <path d={contorno(PERTO, CHAO)} fill="#0f2443" />
      {!calma && JANELAS.map((j, i) => <rect key={`${j.x}-${j.y}`} x={j.x} y={j.y} width="4" height="5" fill="#f3c47a" opacity=".55" className={i % 6 ? undefined : "sim-pisca"} style={i % 6 ? undefined : { animationDelay: `${-i * 0.7}s` }} />)}
      <rect y={CHAO} width="1200" height="90" fill="url(#sim-rio)" />
      <path d={`M0 368h610v24H0z${ARCOS}`} fill="#0b1d38" fillRule="evenodd" />
      {REFLEXOS.map(([x, y, w], i) => <rect key={x} x={x} y={y} width={w} height="1.6" rx="1" fill="#e9ad5a" opacity=".28" className={calma ? undefined : "sim-rio"} style={{ animationDelay: `${-i * 1.3}s` }} />)}
      <path d="M0 442h1200v18H0z" fill="#06122a" />
      <Coqueiro x={38} y={444} escala={1.05} parado={calma} />
      <Coqueiro x={96} y={444} escala={0.72} espelhado parado={calma} />
    </svg>
  );
}
