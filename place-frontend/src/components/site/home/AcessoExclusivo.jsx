import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useAcessoExclusivo } from "@/hooks/useAcessoExclusivo";
import { acessoLiberado } from "@/lib/catalogoHome";
import { rolarAteSecao } from "@/lib/rolagem";
import FormularioContato from "../FormularioContato";

const BENEFICIOS = [
  ["Plantas e implantação", "Veja a distribuição de cada apartamento e do condomínio."],
  ["Valores do mês", "Condições atualizadas da construtora. Prefere resolver tudo online? A gente envia."],
  ["Galeria completa", "Todas as perspectivas e fotos do decorado."],
  ["Avisos de lançamento", "Saiba antes quando abrir um empreendimento com o seu perfil."],
];

/** Faixa de captação: o visitante se cadastra para ver o material completo. */
export default function AcessoExclusivo({ opcoes }) {
  const liberado = useAcessoExclusivo();
  // Quem já chegou cadastrado vê, no celular, só uma faixa curta. Quem acabou de se cadastrar continua vendo a
  // confirmação no lugar do formulário (a seção não some debaixo do dedo).
  const [jaChegouLiberado] = useState(acessoLiberado);

  return (
    <>
    {jaChegouLiberado && (
      <section aria-labelledby="pb-d-exclusivo-curto" className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:hidden">
        <div className="pb-d-exclusivo flex items-center gap-3 rounded-2xl p-4 text-white">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#0f8a5f]/25 text-[#7fe0b8]">
            <Icon name="star" className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="pb-d-exclusivo-curto" className="text-[16px]! font-extrabold leading-tight">Acesso liberado</h2>
            <p className="mt-0.5 text-sm leading-snug text-white/75">Galeria completa, plantas e condições em cada empreendimento.</p>
          </div>
          <button
            type="button"
            onClick={() => rolarAteSecao("lista")}
            className="min-h-11 shrink-0 rounded-xl bg-gold-gradient px-4 text-sm font-bold text-[#1a1408]"
          >
            Ver imóveis
          </button>
        </div>
      </section>
    )}
    <section id="acesso-exclusivo" aria-labelledby="pb-d-exclusivo" className={`mx-auto max-w-7xl scroll-mt-24 px-4 pb-16 pt-16 sm:px-6 sm:pb-24 sm:pt-24 ${jaChegouLiberado ? "max-sm:hidden" : ""}`}>
      <div>
        <div className="pb-d-exclusivo relative overflow-hidden rounded-3xl p-6 text-white sm:p-10 lg:p-12">
          <div className="relative grid gap-8 lg:grid-cols-[1.1fr_.9fr] lg:items-center">
            <div>
              <h2 id="pb-d-exclusivo" className="text-[28px] font-bold leading-tight tracking-tight sm:text-[40px]">
                O material completo fica com quem se cadastra
              </h2>
              <p className="mt-3 max-w-lg text-[15px] leading-7 text-white/75">
                Cadastro rápido e gratuito. Um especialista da Place tira suas dúvidas e você acessa tudo que os portais não mostram.
              </p>
              <dl className="mt-8 grid gap-x-10 gap-y-6 sm:grid-cols-2">
                {BENEFICIOS.map(([titulo, texto]) => (
                  <div key={titulo}>
                    <dt className="text-base font-bold">{titulo}</dt>
                    <dd className="mt-0.5 text-[15px] leading-relaxed text-white/75">{texto}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="pb-d-exclusivo-form rounded-2xl bg-white p-5 text-[#0b203b] sm:p-7">
              {liberado ? (
                <div className="space-y-3 py-6 text-center" role="status">
                  <span className="mx-auto grid size-14 place-items-center rounded-full bg-[#0f8a5f]/12 text-[#0f8a5f]">
                    <Icon name="star" className="size-7" />
                  </span>
                  <h3 className="text-xl font-extrabold">Acesso liberado</h3>
                  <p className="text-sm text-[#516783]">
                    Abra qualquer empreendimento para ver galeria completa, plantas e condições. Um especialista vai falar com você em breve.
                  </p>
                </div>
              ) : (
                <>
                  <h3 className="text-xl font-extrabold">Liberar meu acesso</h3>
                  <p className="mb-4 mt-1 text-sm text-[#516783]">Leva menos de 1 minuto.</p>
                  <FormularioContato opcoes={opcoes} canal="home - acesso exclusivo" textoBotao="Quero ver o material completo" />
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
    </>
  );
}
