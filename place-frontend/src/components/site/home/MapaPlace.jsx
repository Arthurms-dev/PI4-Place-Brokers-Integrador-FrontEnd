import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import { MUNICIPIOS, VIZINHOS, projetar } from "@/data/mapaLitoral";
import { useTamanho } from "@/hooks/useTamanho";
import { agruparCidades, empilhar, enquadrarLitoral, enquadrarPontos, temPontoExato } from "@/lib/mapaPlace";
import { abrirImovel } from "@/lib/transicao";

const MapaDaCidade = lazy(() => import("./MapaDaCidade"));
const PASSO = 46;

/** Meio do município, para a cidade que ainda não tem nenhum ponto exato. */
const CENTRO = { Gravatá: [-8.2011, -35.5648], Caruaru: [-8.2846, -35.9699] };

function meio(grupo) {
  const exatos = grupo.itens.filter(temPontoExato);
  if (!exatos.length) return CENTRO[grupo.cidade] ?? null;
  const media = (campo) => exatos.reduce((s, i) => s + Number(i[campo]), 0) / exatos.length;
  return [media("lat"), media("lng")];
}

/** As luzes acendem de norte a sul quando o mapa aparece na tela, uma vez só. */
function useAceso(ref) {
  const [aceso, setAceso] = useState(typeof IntersectionObserver === "undefined");
  useEffect(() => {
    if (aceso || !ref.current) return undefined;
    const observador = new IntersectionObserver(([e]) => e.isIntersecting && setAceso(true), { threshold: 0.3 });
    observador.observe(ref.current);
    return () => observador.disconnect();
  }, [aceso, ref]);
  return aceso;
}

function CartaoDaCidade({ item, ativo, onFocar }) {
  const navigate = useNavigate();
  return (
    <li data-item={item.id} className="w-[78%] shrink-0 snap-center sm:w-[20rem] lg:w-full">
      <Link to={`/imoveis/${item.id}`} onClick={(e) => abrirImovel(e, navigate)} onMouseEnter={() => onFocar(item.id)} onFocus={() => onFocar(item.id)}
        className={`flex min-h-24 items-center gap-3.5 rounded-xl p-2 transition-colors ${ativo ? "bg-white text-[#0b203b]" : "bg-[#143256] text-white lg:bg-transparent"}`}>
        {item.image ? <img src={item.miniatura || item.image} alt="" loading="lazy" className="h-20 w-24 shrink-0 rounded-lg object-cover" /> : <span className="h-20 w-24 shrink-0 rounded-lg bg-[#1f4c7e]" />}
        <span className="min-w-0">
          <b className="line-clamp-2 text-[17px] font-bold leading-snug">{item.title}</b>
          <span className={`block truncate text-sm ${ativo ? "text-[#516783]" : "text-[#b9c8dc]"}`}>{item.bairro || item.cidade}</span>
          <span className="block text-[15px] font-semibold tabular-nums">{item.precoValor}</span>
          {!temPontoExato(item) && <span className={`block text-sm ${ativo ? "text-[#516783]" : "text-[#b9c8dc]"}`}>Endereço com o corretor</span>}
        </span>
      </Link>
    </li>
  );
}

/** Onde a Place vende: o litoral desenhado, cada imóvel no seu ponto. Escolher a cidade abre o mapa com as ruas. */
export default function MapaPlace({ itens, onVerNaLista }) {
  const grupos = useMemo(() => agruparCidades(itens).map((g) => ({ ...g, meio: meio(g) })), [itens]);
  // O mapa só monta com os imóveis em mãos: ele mede o próprio espaço ao entrar na tela.
  return grupos.length < 2 ? null : <Litoral itens={itens} grupos={grupos} onVerNaLista={onVerNaLista} />;
}

function Litoral({ itens, grupos, onVerNaLista }) {
  const quadro = useRef(null);
  const lista = useRef(null);
  const secao = useRef(null);
  const voltar = useRef(null);
  const tamanho = useTamanho(quadro);
  const aceso = useAceso(quadro);
  const [cidade, setCidade] = useState(null);
  const [sobre, setSobre] = useState(null);
  const [foco, setFoco] = useState(null);
  const anterior = useRef(null);

  const exatos = useMemo(() => itens.filter(temPontoExato).sort((a, b) => b.lat - a.lat), [itens]);
  const comImoveis = useMemo(() => new Set(grupos.map((g) => g.cidade)), [grupos]);

  const largo = tamanho.w >= 900;
  // Abriu a cidade: o teclado vai para o "Todo o litoral" e, no celular, o mapa sobe para os imóveis caberem na tela. Fechou: volta para o nome da cidade.
  useEffect(() => {
    if (cidade) {
      voltar.current?.focus({ preventScroll: true });
      if (!largo) secao.current?.scrollIntoView?.({ block: "start", behavior: "smooth" });
    } else if (anterior.current) {
      secao.current?.querySelector(`[data-cidade="${anterior.current}"]`)?.focus({ preventScroll: true });
    }
    anterior.current = cidade;
  }, [cidade]); // eslint-disable-line react-hooks/exhaustive-deps
  // Onde começam os nomes. No celular, a coluna guarda espaço para "Jaboatão dos Guararapes" inteiro.
  const colunaX = largo ? tamanho.w * 0.68 : Math.min(tamanho.w * 0.52, tamanho.w - 226);
  const litoral = enquadrarLitoral(tamanho, largo ? tamanho.w * 0.56 : colunaX - 48);
  const aberta = grupos.find((g) => g.cidade === cidade);
  const pontosDaCidade = aberta?.itens.filter(temPontoExato) ?? [];
  const vista = aberta?.meio
    ? enquadrarPontos(pontosDaCidade.length ? pontosDaCidade.map((i) => [i.lat, i.lng]) : [aberta.meio], tamanho)
    : litoral;

  // Nomes sobre o mar, na ordem do mapa. Quem fica longe da costa (agreste) vai para o "Também em".
  const noMapa = grupos
    .filter((g) => g.meio)
    .map((g) => {
      const [x, y] = projetar(...g.meio);
      return { ...g, x, px: x * litoral.s + litoral.x, py: y * litoral.s + litoral.y };
    });
  const costa = noMapa.filter((g) => g.x > 1150).sort((a, b) => a.py - b.py);
  const alturas = empilhar(costa.map((g) => g.py), PASSO, tamanho.h);
  const longe = grupos.filter((g) => !costa.some((c) => c.cidade === g.cidade));

  const abrir = (nome) => {
    setCidade(nome);
    setSobre(null);
    setFoco(grupos.find((g) => g.cidade === nome)?.itens.find(temPontoExato)?.id ?? null);
    lista.current?.scrollTo({ left: 0, top: 0 });
  };
  const escolherPonto = (id) => {
    setFoco(id);
    const alvo = lista.current?.querySelector(`[data-item="${id}"]`);
    const calha = lista.current;
    if (alvo && calha) calha.scrollTo({ left: alvo.offsetLeft - (calha.clientWidth - alvo.clientWidth) / 2, top: alvo.offsetTop - 80, behavior: "smooth" });
  };
  // No celular, o cartão que está no meio da tela é o que acende no mapa.
  const aoRolar = (e) => {
    const calha = e.currentTarget;
    if (calha.scrollWidth <= calha.clientWidth + 4) return;
    const centro = calha.scrollLeft + calha.clientWidth / 2;
    const perto = [...calha.children].reduce((a, b) => (Math.abs(b.offsetLeft + b.clientWidth / 2 - centro) < Math.abs(a.offsetLeft + a.clientWidth / 2 - centro) ? b : a));
    setFoco(perto.dataset.item);
  };

  const botaoCidade = (g, className, style) => (
    <button key={g.cidade} type="button" data-cidade={g.cidade} onClick={() => abrir(g.cidade)} onMouseEnter={() => setSobre(g.cidade)} onMouseLeave={() => setSobre(null)} onFocus={() => setSobre(g.cidade)} onBlur={() => setSobre(null)}
      style={style} className={`flex min-h-11 items-center gap-2 whitespace-nowrap rounded-lg text-left text-[15px] font-semibold text-white transition-colors hover:text-[#f3c47a] sm:text-[17px] ${className}`}>
      {g.cidade} <span className="font-normal tabular-nums text-[#e9ad5a]">{g.itens.length}</span>
    </button>
  );

  return (
    <section ref={secao} id="cidades" aria-labelledby="titulo-cidades" className="relative mt-16 overflow-hidden bg-[#0b203b] text-white sm:mt-20">
      <div className={`px-4 pb-6 pt-10 sm:px-6 lg:pointer-events-none lg:absolute lg:left-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))] lg:top-0 lg:z-10 lg:max-w-[23rem] lg:p-0 lg:pt-14 transition-opacity duration-300 ${aberta ? "max-lg:hidden lg:opacity-0" : ""}`}>
        <h2 id="titulo-cidades" className="text-[28px] font-bold leading-tight tracking-tight sm:text-[40px]">Do litoral norte ao sul, a Place está perto de você</h2>
        <p className="mt-3 text-[15px] text-[#b9c8dc] sm:text-[17px]">Cada luz é um imóvel à venda. Escolha a cidade para ver as ruas.</p>
        {largo && !aberta && longe.length > 0 && <p className="pointer-events-auto mt-5 flex flex-wrap items-center gap-x-5 text-[17px] text-[#b9c8dc]">Também em {longe.map((g) => botaoCidade(g, ""))}</p>}
      </div>

      <div ref={quadro} className={`pb-mapa relative lg:h-[680px] ${aberta ? "h-[min(340px,45svh)]" : "h-[500px]"} ${aceso ? "pb-mapa-aceso" : ""}`}>
        <svg aria-hidden="true" className="absolute inset-0 size-full">
          <radialGradient id="pb-luz">
            <stop offset="0" stopColor="#ffd898" stopOpacity=".75" />
            <stop offset=".3" stopColor="#e9ad5a" stopOpacity=".32" />
            <stop offset="1" stopColor="#e9ad5a" stopOpacity="0" />
          </radialGradient>
          <g className="pb-mapa-terra" style={{ transform: `translate(${vista.x}px, ${vista.y}px) scale(${vista.s})` }}>
            <rect x="-3000" y="-2000" width="3700" height="6000" fill="#102a4a" />
            <path d={VIZINHOS} fill="#102a4a" />
            {MUNICIPIOS.map(([nome, d]) => (
              <path key={nome} d={d} fill={nome === (sobre ?? cidade) ? "#2a5f9b" : comImoveis.has(nome) ? "#1b4472" : "#143256"} />
            ))}
            {exatos.map((item, i) => {
              const [x, y] = projetar(item.lat, item.lng);
              return (
                <g key={item.id} className="pb-mapa-luz" style={{ animationDelay: `${i * 28}ms` }}>
                  <circle cx={x} cy={y} r={(sobre === item.cidade ? 24 : 15) / litoral.s} fill="url(#pb-luz)" className="pb-mapa-halo" />
                  <circle cx={x} cy={y} r={2.4 / litoral.s} fill="#fff3dc" />
                </g>
              );
            })}
          </g>
        </svg>

        <div className={`transition-opacity duration-300 ${aberta ? "pointer-events-none opacity-0" : ""}`} inert={Boolean(aberta)}>
          <svg aria-hidden="true" className="absolute inset-0 size-full">
            {costa.map((g, i) => (
              <polyline key={g.cidade} fill="none" stroke={sobre === g.cidade ? "#e9ad5a" : "#4a6b94"} strokeWidth="1"
                points={`${g.px + 9},${g.py} ${colunaX - 34},${alturas[i]} ${colunaX - 8},${alturas[i]}`} />
            ))}
          </svg>
          {costa.map((g, i) => botaoCidade(g, "absolute -translate-y-1/2", { left: colunaX, top: alturas[i] }))}
        </div>

        {aberta && pontosDaCidade.length > 0 && (
          <Suspense fallback={null}>
            <MapaDaCidade key={aberta.cidade} itens={pontosDaCidade} foco={foco} onEscolher={escolherPonto} largo={largo} />
          </Suspense>
        )}
      </div>

      {!largo && !aberta && longe.length > 0 && (
        <p className="flex flex-wrap items-center gap-x-6 px-4 pb-6 text-[15px] text-[#b9c8dc] sm:px-6">Também em {longe.map((g) => botaoCidade(g, ""))}</p>
      )}

      {aberta && (
        <div className="pb-mapa-painel z-10 bg-[#0b203b] lg:absolute lg:inset-y-6 lg:right-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))] lg:flex lg:w-[23rem] lg:flex-col lg:overflow-hidden lg:rounded-2xl">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-4">
            <button ref={voltar} type="button" onClick={() => setCidade(null)} className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-[15px] font-semibold">
              <Icon name="chevronLeft" className="size-5" /> Todo o litoral
            </button>
            <button type="button" onClick={() => onVerNaLista(aberta.cidade)} className="min-h-11 text-[15px] font-semibold text-[#f3c47a] underline underline-offset-4">Ver na lista</button>
          </div>
          <h3 className="px-4 text-2xl font-bold tracking-tight sm:px-6 lg:px-4">{aberta.cidade}</h3>
          <ul ref={lista} onScroll={aoRolar} className="relative mt-3 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4 pb-6 [scrollbar-width:none] sm:px-6 lg:snap-none lg:flex-col lg:gap-1 lg:overflow-y-auto lg:px-2 lg:pb-3 lg:[scrollbar-width:thin]">
            {aberta.itens.map((item) => <CartaoDaCidade key={item.id} item={item} ativo={item.id === foco} onFocar={setFoco} />)}
          </ul>
        </div>
      )}
    </section>
  );
}
