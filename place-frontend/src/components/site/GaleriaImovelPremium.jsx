import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { comTransicao } from '@/lib/transicao';

/** Fade curto quando a foto termina de carregar: esconde o "pipocar" do fundo azul. */
const FADE = 'transition-opacity duration-300 motion-reduce:transition-none';

// A API grava uma miniatura de 256 px ao lado de cada foto da galeria, com o mesmo nome e o final -256.
const miniatura = (src) => src.replace(/\.webp$/, '-256.webp');

function Foto({ foto, titulo, indice, principal, perto, className }) {
  const [falhou, setFalhou] = useState(false);
  const [carregada, setCarregada] = useState(false);
  useEffect(() => setFalhou(false), [foto.src]);
  if (falhou) {
    return <div role="img" aria-label={`Imagem ${indice + 1} de ${titulo} indisponível`} className={`grid place-items-center bg-[#172c46] text-sm text-white/80 ${className}`}>
      Imagem indisponível
    </div>;
  }
  return <img
    src={foto.src}
    alt={foto.alt}
    width="1280"
    height="800"
    loading={principal || perto ? 'eager' : 'lazy'}
    fetchPriority={principal ? 'high' : 'auto'}
    decoding="async"
    draggable={false}
    ref={(el) => { if (el?.complete && el.naturalWidth) setCarregada(true); }}
    onLoad={() => setCarregada(true)}
    onError={() => setFalhou(true)}
    className={`${className} ${FADE} ${carregada ? 'opacity-100' : 'opacity-0'}`}
  />;
}

/** Galeria pública responsiva; somente URLs entregues pelo catálogo e filtradas pela camada de dados. */
export default function GaleriaImovelPremium({ imagens = [], titulo = 'Empreendimento', capa = null }) {
  const fotos = useMemo(() => Array.isArray(imagens) ? imagens.filter((f) => f?.src) : [], [imagens]);
  const [atual, setAtual] = useState(0);
  const [ampliada, setAmpliada] = useState(false);
  const trilho = useRef(null);
  const quadro = useRef(null);
  // Na tela cheia, a foto anterior fica até a nova carregar: a troca nunca passa por uma tela vazia.
  const [prontas, setProntas] = useState(() => new Set());
  const [srcMostrada, setSrcMostrada] = useState(null);
  const marcarPronta = (src) => setProntas((s) => (s.has(src) ? s : new Set(s).add(src)));
  const expandirRef = useRef(null);
  const fecharRef = useRef(null);

  const irPara = useCallback((indice) => {
    if (!fotos.length) return;
    const novo = Math.max(0, Math.min(fotos.length - 1, indice));
    const trocar = () => {
      flushSync(() => setAtual(novo));
      trilho.current?.scrollTo({ left: novo * trilho.current.clientWidth, behavior: 'instant' });
    };
    // Pelos botões, uma foto vira a outra no lugar. Com o dedo, continua deslizando.
    if (ampliada) trocar();
    else comTransicao(trocar, { de: quadro.current, pronto: () => true, para: () => quadro.current, nome: 'pb-galeria' });
  }, [fotos.length, ampliada]);

  useEffect(() => {
    setAtual(0);
    setAmpliada(false);
    trilho.current?.scrollTo({ left: 0, behavior: 'instant' });
  }, [titulo]);

  useEffect(() => {
    if (atual >= fotos.length && fotos.length) setAtual(fotos.length - 1);
  }, [atual, fotos.length]);

  useEffect(() => {
    if (!ampliada) return undefined;
    const anterior = document.activeElement;
    fecharRef.current?.focus();
    return () => { if (anterior?.isConnected) anterior.focus?.(); };
  }, [ampliada]);

  useEffect(() => {
    if (!ampliada) return undefined;
    const tecla = (evento) => {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        evento.stopImmediatePropagation?.();
        setAmpliada(false);
      } else if (evento.key === 'ArrowLeft') {
        evento.preventDefault();
        irPara(atual - 1);
      } else if (evento.key === 'ArrowRight') {
        evento.preventDefault();
        irPara(atual + 1);
      }
    };
    document.addEventListener('keydown', tecla, true);
    return () => document.removeEventListener('keydown', tecla, true);
  }, [ampliada, atual, irPara]);

  if (fotos.length === 0) return (
    <div className="grid aspect-[4/3] place-content-center gap-2 rounded-2xl bg-[#172c46] px-5 text-center text-white">
      <span className="text-3xl text-[#e9ad5a]" aria-hidden="true">⌂</span>
      <p className="text-sm font-semibold">Galeria em preparação</p>
      <p className="max-w-xs text-xs text-white/60">Peça mais imagens deste empreendimento ao corretor.</p>
    </div>
  );
  const mosaico = fotos.length > 2;
  const foco = fotos[Math.min(atual, fotos.length - 1)];
  if (ampliada && srcMostrada !== foco.src && prontas.has(foco.src)) setSrcMostrada(foco.src);

  return (
    <section aria-label={`Fotos de ${titulo}`} className="min-w-0 space-y-3">
      <div ref={quadro} className={mosaico ? 'grid gap-2.5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]' : ''}>
      {/* No celular a foto vai de borda a borda; no computador, as duas seguintes aparecem ao lado. */}
      <div data-foto-detalhe className="relative overflow-hidden rounded-2xl bg-[#122842] bg-cover bg-center max-sm:-mx-4 max-sm:rounded-none" style={capa ? { backgroundImage: `url("${capa}")` } : undefined}>
        <div
          ref={trilho}
          aria-label="Galeria do empreendimento. Deslize horizontalmente para ver outras fotos."
          onScroll={(evento) => {
            const el = evento.currentTarget;
            if (el.clientWidth) setAtual(Math.max(0, Math.min(fotos.length - 1, Math.round(el.scrollLeft / el.clientWidth))));
          }}
          className="flex aspect-[4/3] snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-smooth [scrollbar-width:none] sm:aspect-[16/10] lg:aspect-auto lg:h-[min(33rem,64vh)] [&::-webkit-scrollbar]:hidden"
        >
          {fotos.map((foto, i) => (
            <div key={`${foto.src}-${i}`} className={`h-full w-full shrink-0 snap-center overflow-hidden ${i === 0 && capa ? '' : 'bg-[#dde5ee]'}`}>
              <Foto foto={foto} titulo={titulo} indice={i} principal={i === 0} perto={i >= atual - 1 && i <= atual + (atual ? 4 : 1)} className="h-full w-full object-cover" />
            </div>
          ))}
        </div>
        <button
          ref={expandirRef}
          type="button"
          onClick={() => setAmpliada(true)}
          aria-label="Ampliar foto selecionada"
          className="absolute bottom-3 right-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-white/95 px-4 text-sm font-bold text-[#0b203b] shadow-lg transition hover:bg-white focus-visible:outline-2 focus-visible:outline-[#e9ad5a]"
        >
          {fotos.length > 1 ? `Ver as ${fotos.length} fotos` : 'Ampliar'}
        </button>
        <span aria-live="polite" className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-[#08152b]/85 px-3 py-1.5 text-xs text-white">
          {atual + 1} / {fotos.length}
        </span>
        {fotos.length > 1 && <>
          <button type="button" disabled={atual === 0} aria-label="Foto anterior" onClick={() => irPara(atual - 1)} className="absolute left-2 top-1/2 grid min-h-11 min-w-11 -translate-y-1/2 place-items-center rounded-full bg-[#08152b]/80 text-2xl text-white disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-[#e9ad5a] sm:left-3">‹</button>
          <button type="button" disabled={atual === fotos.length - 1} aria-label="Próxima foto" onClick={() => irPara(atual + 1)} className="absolute right-2 top-1/2 grid min-h-11 min-w-11 -translate-y-1/2 place-items-center rounded-full bg-[#08152b]/80 text-2xl text-white disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-[#e9ad5a] sm:right-3">›</button>
        </>}
      </div>
      {mosaico && (
        <div className="hidden min-h-0 gap-2.5 lg:grid lg:grid-rows-2">
          {/* As duas seguintes à que está aberta, para nunca repetir a foto grande ao lado. */}
          {[1, 2].map((n) => (atual + n) % fotos.length).map((i) => (
            <button key={`lado-${fotos[i].src}`} type="button" onClick={() => { irPara(i); setAmpliada(true); }} aria-label={`Ampliar foto ${i + 1}`}
              className="group relative min-h-0 overflow-hidden rounded-2xl bg-[#dde5ee] focus-visible:outline-2 focus-visible:outline-[#e9ad5a]">
              <img src={fotos[i].src} alt="" decoding="async" className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105" />
            </button>
          ))}
        </div>
      )}
      </div>
      {fotos.length > 1 && <>
        <div aria-label="Miniaturas das fotos" className={`max-w-full hidden sm:flex ${mosaico ? 'lg:hidden' : ''} gap-2 overflow-x-auto overscroll-x-contain pb-1 [scrollbar-width:thin]`}>
          {fotos.map((foto, i) => (
            <button
              key={`miniatura-${foto.src}-${i}`}
              type="button"
              onClick={() => irPara(i)}
              aria-label={`Ver foto ${i + 1}: ${foto.alt}`}
              aria-current={i === atual ? 'true' : undefined}
              className={`h-[4.4rem] w-[6rem] shrink-0 overflow-hidden rounded-xl border-2 transition-opacity focus-visible:outline-2 focus-visible:outline-[#e9ad5a] ${i === atual ? 'border-[#e9ad5a] opacity-100' : 'border-transparent opacity-70 hover:opacity-100'}`}
            >
              <img src={miniatura(foto.src)} alt="" width="128" height="96" loading="lazy" decoding="async" className="h-full w-full object-cover"
                // Foto sem miniatura: usa a grande.
                onError={(e) => { if (e.currentTarget.getAttribute('src') !== foto.src) e.currentTarget.src = foto.src; }} />
            </button>
          ))}
        </div>
      </>}

      {ampliada && createPortal(
        <div role="dialog" aria-modal="true" aria-label={`Imagem ampliada: ${titulo}`} className="fixed inset-0 z-[100] flex flex-col bg-[#050b15]/98 p-3 text-white sm:p-6">
          <header className="flex shrink-0 items-center justify-between gap-3 pb-3">
            <div className="min-w-0"><p className="truncate text-sm font-semibold">{titulo}</p><p className="text-xs text-white/60">Foto {atual + 1} de {fotos.length}</p></div>
            <button ref={fecharRef} type="button" onClick={() => setAmpliada(false)} className="min-h-11 rounded-full border border-white/30 px-5 text-sm font-semibold hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-[#e9ad5a]">Fechar <span aria-hidden="true">×</span></button>
          </header>
          <div className="relative min-h-0 flex-1" onMouseDown={(e) => { if (e.target === e.currentTarget) setAmpliada(false); }}>
            {fotos.filter((f, i) => Math.abs(i - atual) <= 1 || f.src === srcMostrada).map((f) => (
              <img
                key={f.src}
                src={f.src}
                alt={f === foco ? f.alt : ''}
                ref={(el) => { if (el?.complete && el.naturalWidth) marcarPronta(f.src); }}
                onLoad={() => marcarPronta(f.src)}
                className={`absolute inset-0 m-auto max-h-full max-w-full object-contain transition-opacity motion-reduce:transition-none ${f.src === srcMostrada ? 'z-10 opacity-100 duration-200' : 'pointer-events-none opacity-0 delay-200 duration-0'}`}
              />
            ))}
          </div>
          {fotos.length > 1 && <footer className="flex shrink-0 items-center justify-between gap-3 pt-3">
            <button type="button" disabled={atual === 0} onClick={() => irPara(atual - 1)} className="min-h-11 rounded-full border border-white/30 px-5 text-sm disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-[#e9ad5a]">← Anterior</button>
            <span className="text-xs text-white/60">Use as setas do teclado</span>
            <button type="button" disabled={atual === fotos.length - 1} onClick={() => irPara(atual + 1)} className="min-h-11 rounded-full border border-white/30 px-5 text-sm disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-[#e9ad5a]">Próxima →</button>
          </footer>}
        </div>, document.body,
      )}
    </section>
  );
}
