import { Icon } from "@/components/ui/Icon";
import {
  DEPOIMENTOS,
  DESTAQUES,
  NUMEROS_DA_PLACE,
  PERFIL_INSTAGRAM,
  PREMIACOES,
  SONHOS_REALIZADOS,
  VIDEOS_DO_INSTAGRAM,
  linkDoVideo,
} from "@/lib/provaSocial";
import fotoDoTime from "@/assets/instagram/time-place.webp";
import caruaru from "@/assets/instagram/caruaru.webp";
import clienteChavePlace from "@/assets/instagram/cliente-chave-place.webp";
import clienteEVenda from "@/assets/instagram/cliente-e-venda.webp";
import clienteEmilyMateus from "@/assets/instagram/cliente-emily-mateus.webp";
import clienteFamiliaContrato from "@/assets/instagram/cliente-familia-contrato.webp";
import clienteJangaGarden from "@/assets/instagram/cliente-janga-garden.webp";
import clienteSonhoRealizado from "@/assets/instagram/cliente-sonho-realizado.webp";
import maquinaDeVendas from "@/assets/instagram/maquina-de-vendas.webp";
import papoDeImovel from "@/assets/instagram/papo-de-imovel.webp";
import pedidoEspecial from "@/assets/instagram/pedido-especial.webp";
import pertoDoMar from "@/assets/instagram/perto-do-mar.webp";
import premioBoraAbril2025 from "@/assets/instagram/premio-bora-abril-2025.webp";
import premioCarrilhoAbril2025 from "@/assets/instagram/premio-carrilho-abril-2025.webp";
import premioCarrilhoMelhores2025 from "@/assets/instagram/premio-carrilho-melhores-2025.webp";
import premioMaxplural2024 from "@/assets/instagram/premio-maxplural-2024.webp";
import timeMetaDoMes from "@/assets/instagram/time-meta-do-mes.webp";

// Imagens salvas no próprio site: sem script do Instagram (que põe cookies de terceiros) e sem link que expira.
const IMAGENS = {
  caruaru,
  "cliente-chave-place": clienteChavePlace,
  "cliente-e-venda": clienteEVenda,
  "cliente-emily-mateus": clienteEmilyMateus,
  "cliente-familia-contrato": clienteFamiliaContrato,
  "cliente-janga-garden": clienteJangaGarden,
  "cliente-sonho-realizado": clienteSonhoRealizado,
  "maquina-de-vendas": maquinaDeVendas,
  "papo-de-imovel": papoDeImovel,
  "pedido-especial": pedidoEspecial,
  "perto-do-mar": pertoDoMar,
  "premio-bora-abril-2025": premioBoraAbril2025,
  "premio-carrilho-abril-2025": premioCarrilhoAbril2025,
  "premio-carrilho-melhores-2025": premioCarrilhoMelhores2025,
  "premio-maxplural-2024": premioMaxplural2024,
  "time-meta-do-mes": timeMetaDoMes,
};

// No celular, prêmios e clientes deslizam para o lado (a próxima foto aparece cortada na borda); do tablet para cima, grade.
const CARROSSEL =
  "max-sm:-mx-4 max-sm:flex max-sm:snap-x max-sm:snap-mandatory max-sm:scroll-px-4 max-sm:overflow-x-auto max-sm:px-4 max-sm:pb-2";

function LinkMais({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 text-[15px] font-semibold text-[#8a5d22] underline decoration-[#d6af78] underline-offset-4 hover:decoration-current">
      {children}
    </a>
  );
}

/** Números reais da Place (vendas, nota no Google, Instagram e CRECI). */
export function NumerosDaPlace({ className = "" }) {
  return (
    <dl className={`grid grid-cols-2 gap-x-8 gap-y-6 ${className}`} aria-label="A Place Brokers em números">
      {NUMEROS_DA_PLACE.map((n) => (
        <div key={n.id} className="relative flex flex-col-reverse justify-end">
          <dt className="text-[15px] leading-snug text-[#516783]">
            {n.link ? <a href={n.link} target="_blank" rel="noreferrer" className="underline decoration-[#c3cfdc] underline-offset-4 after:absolute after:inset-0 hover:decoration-current">{n.rotulo}</a> : n.rotulo}
          </dt>
          <dd className="text-[26px] font-bold leading-tight tracking-tight tabular-nums text-[#0b203b]">{n.valor}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Prêmios que as construtoras deram à Place. */
export function Premiacoes() {
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h3 className="text-xl font-bold tracking-tight text-[#0b203b] sm:text-2xl">Reconhecida pelas construtoras</h3>
        <LinkMais href={DESTAQUES.premiacoes}>Ver as premiações</LinkMais>
      </div>
      <ul className="mt-4 grid gap-x-12 gap-y-5 sm:grid-cols-2" aria-label="Prêmios da Place Brokers">
        {PREMIACOES.map((p) => (
          <li key={p.id} className="flex items-center gap-4">
            <img src={IMAGENS[p.imagem]} alt={`Place Brokers premiada pela ${p.construtora}: ${p.titulo} (${p.quando})`} width="400" height="400" loading="lazy" decoding="async" className="size-24 shrink-0 rounded-2xl object-cover sm:size-28" />
            <div className="min-w-0">
              <p className="text-[17px] font-bold leading-snug text-[#0b203b]">{p.titulo}</p>
              <p className="mt-0.5 text-[15px] text-[#516783]">{p.construtora}<span className="block">{p.quando}</span></p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Home: o time em destaque e, em volta, clientes no dia da compra (fotos que a Place publicou no Instagram). */
function Clientes() {
  return (
    <ul className={`grid grid-cols-3 gap-3 lg:grid-cols-5 ${CARROSSEL}`} aria-label="O time e os clientes da Place Brokers">
      <li className="col-span-3 overflow-hidden rounded-2xl max-sm:w-[82vw] max-sm:shrink-0 max-sm:snap-start sm:row-span-2 lg:col-span-2">
        <img src={fotoDoTime} alt="Time da Place Brokers reunido em treinamento no escritório" width="1024" height="768" loading="lazy" decoding="async" className="size-full origin-[50%_88%] scale-[1.35] object-cover max-sm:aspect-4/3 sm:max-lg:aspect-video" />
      </li>
      {SONHOS_REALIZADOS.map((s) => (
        <li key={s.id} className="max-sm:w-[54vw] max-sm:max-w-[240px] max-sm:shrink-0 max-sm:snap-start">
          <img src={IMAGENS[s.imagem]} alt={`Clientes da Place Brokers: ${s.legenda}`} width="400" height="400" loading="lazy" decoding="async" className="aspect-square size-full rounded-2xl object-cover" />
        </li>
      ))}
    </ul>
  );
}

function Video({ video }) {
  return (
    <a
      href={linkDoVideo(video.id)}
      target="_blank"
      rel="noreferrer"
      aria-label={`Ver no Instagram: ${video.legenda}`}
      className="group relative block aspect-9/16 overflow-hidden rounded-2xl border border-line bg-[#0b203b] shadow-sm transition duration-300 hover:border-gold/60 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#ad7832]"
    >
      <img src={IMAGENS[video.capa]} alt="" width="360" height="640" loading="lazy" decoding="async" className="size-full object-cover transition-transform duration-700" />
      <span className="absolute right-2.5 top-2.5 grid size-8 place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="ml-0.5 size-3.5" fill="currentColor"><path d="M8 5.5v13l10.5-6.5z" /></svg>
      </span>
    </a>
  );
}

/** Vídeos do time no Instagram (usado na página Sobre). */
export function VideosDoTime() {
  return (
    <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-6" aria-label="Vídeos do time no Instagram">
      {VIDEOS_DO_INSTAGRAM.map((video) => (
        <li key={video.id} className="w-[42vw] max-w-[220px] shrink-0 snap-start sm:w-auto sm:max-w-none">
          <Video video={video} />
        </li>
      ))}
    </ul>
  );
}

/** Home: "Quem é a Place" com fotos, números e prêmios reais. */
export default function ProvaSocial() {
  return (
    <section id="a-place" aria-labelledby="titulo-a-place" className="mx-auto max-w-7xl scroll-mt-20 px-4 pt-16 sm:px-6 sm:pt-24">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-x-12 gap-y-3">
        <div className="max-w-xl">
          <h2 id="titulo-a-place" className="text-2xl font-bold tracking-tight text-[#0b203b] sm:text-[32px]">Gente de verdade do seu lado</h2>
          <p className="mt-2 text-[16px] leading-relaxed text-[#516783]">
            Imobiliária de Recife desde 2023, com time próprio de corretores em Recife, na Região Metropolitana, em Caruaru e no litoral.
          </p>
        </div>
        <div className="flex flex-wrap gap-x-6">
          <LinkMais href={DEPOIMENTOS}>Ver depoimentos</LinkMais>
          <LinkMais href={PERFIL_INSTAGRAM.url}>Seguir @{PERFIL_INSTAGRAM.usuario}</LinkMais>
        </div>
      </div>
      <Clientes />
      <div className="mt-12 grid gap-x-16 gap-y-12 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <NumerosDaPlace className="lg:grid-cols-1" />
        <Premiacoes />
      </div>
    </section>
  );
}
