import { useEffect, useRef, useState } from "react";
import { CAMPO } from "@/components/admin/equipe/ui";
import { CampoMoeda } from "@/components/simulador/CampoMoeda";
import { CampoData } from "@/components/simulador/CampoData";
import { Escolha } from "@/components/simulador/Escolha";
import { NumeroVivo } from "@/components/simulador/NumeroVivo";
import { CenaRecife } from "@/components/simulador/CenaRecife";
import { Predio } from "@/components/simulador/PredioDoValor";
import { FotoImovel } from "@/components/ui/FotoImovel";
import { Icon } from "@/components/ui/Icon";
import { hojeISO, previa } from "@/lib/simulador/calculo";
import { MUNICIPIOS_PE } from "@/lib/simulador/municipiosPE";
import { porcento, prazoEmAnos, reais } from "@/lib/simulador/texto";

const SIM_NAO = [[true, "Sim"], [false, "Não"]];

const PERGUNTAS = [
  { id: "valorImovel", titulo: "Qual é o imóvel?", falta: (d) => !d.valorImovel && "Informe o valor do imóvel." },
  { id: "renda", titulo: "Qual é a renda bruta da família por mês?", ajuda: "Some a renda de todos que vão comprar juntos, antes dos descontos.", falta: (d) => !d.renda && "Informe a renda." },
  {
    id: "nascimento", titulo: "Quando nasceu o comprador mais velho?", ajuda: "A idade define o prazo máximo e o preço do seguro.",
    falta: (d) => !(d.nascimento >= "1900-01-01" && d.nascimento <= hojeISO()) && "Informe a data de nascimento.",
  },
  { id: "cotista", titulo: "Tem 3 anos ou mais de trabalho com FGTS?", ajuda: "Vale somar todos os empregos. Reduz os juros.", opcoes: SIM_NAO },
  { id: "unipessoal", titulo: "Quem entra na proposta?", ajuda: "Com dependente ou outro comprador, o subsídio é maior.", opcoes: [[false, "Família ou dupla"], [true, "Só o comprador"]] },
  { id: "jaTeveSubsidio", titulo: "Já recebeu subsídio do governo para comprar imóvel?", ajuda: "Desde maio de 2005. O benefício é dado uma vez só.", opcoes: SIM_NAO },
  { id: "temOutroImovel", titulo: "Já tem imóvel na mesma cidade?", opcoes: SIM_NAO },
  { id: "temFinanciamento", titulo: "Já tem financiamento habitacional ativo?", opcoes: SIM_NAO },
];

// No computador as perguntas aparecem em três blocos.
const GRUPOS = [
  { titulo: "O imóvel", ids: ["valorImovel"] },
  { titulo: "Quem vai comprar", ids: ["renda", "nascimento", "cotista", "unipessoal"] },
  { titulo: "Para confirmar o programa", ids: ["jaTeveSubsidio", "temOutroImovel", "temFinanciamento"] },
];

const oQueFalta = (p, dados) => (p.opcoes ? dados[p.id] == null && "Escolha uma opção." : p.falta(dados)) || null;
const noCelular = () => Boolean(window.matchMedia?.("(max-width: 1023px)")?.matches);

/** Lista de opções com a seta alinhada ao texto do campo (a do navegador cola na borda). */
function Lista({ className, children, ...props }) {
  return (
    <span className="relative mt-1.5 block">
      <select {...props} className={`${className} appearance-none truncate border-line pr-11 focus:border-gold`}>{children}</select>
      <Icon name="chevronDown" className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-ink-2" />
    </span>
  );
}

/** O prédio acende conforme as respostas chegam e já mostra o que dá para saber. */
function Painel({ dados, empreendimento, passo }) {
  const respondidas = PERGUNTAS.filter((p) => !oQueFalta(p, dados)).length;
  const acesas = Math.round((respondidas / PERGUNTAS.length) * 100);
  const p = previa(dados);
  const passou = p.teto != null && dados.valorImovel > p.teto;
  const fatos = [
    ["Teto do imóvel", p.teto, reais, passou && "Acima do teto: entra em outra linha."],
    ["Juros", p.juros, (n) => `${porcento(n)} ao ano`],
    ["Prazo máximo", p.prazo, (n) => prazoEmAnos(Math.round(n)) || "Não dá para financiar"],
    ["Subsídio do FGTS", p.subsidio, reais],
  ].filter(([, valor]) => valor != null);

  return (
    <aside className="relative overflow-hidden rounded-3xl border border-line lg:sticky lg:top-24 lg:self-start">
      <CenaRecife className="absolute inset-x-0 top-0 h-32 w-full lg:h-[23rem]" />
      <div className="relative flex h-32 items-start justify-between p-5 lg:h-[23rem] lg:p-6">
        <div className="max-w-[62%] lg:max-w-none">
          <p className="text-sm text-[#dfe7f4]" aria-live="polite">
            <span className="lg:hidden">Pergunta {passo + 1} de {PERGUNTAS.length}</span>
            <span className="max-lg:hidden">{respondidas} de {PERGUNTAS.length} respostas</span>
          </p>
          <p className="text-lg font-bold leading-snug tracking-tight text-white lg:text-xl">{empreendimento?.nome ?? "Imóvel do cliente"}</p>
          {dados.valorImovel && <p className="text-sm tabular-nums text-[#dfe7f4]">{reais(dados.valorImovel)}</p>}
        </div>
        <Predio corDa={(n) => (n < acesas ? "#e9ad5a" : null)} className="absolute bottom-0 right-6 h-28 w-auto lg:inset-x-0 lg:mx-auto lg:h-64" />
      </div>
      {/* Celular: um traço por pergunta. */}
      <div className="relative flex gap-1 bg-card px-5 py-3 lg:hidden" aria-hidden="true">
        {PERGUNTAS.map((q, i) => <span key={q.id} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${i < passo || (i === passo && !oQueFalta(q, dados)) ? "bg-gold" : i === passo ? "bg-gold/45" : "bg-white/10"}`} />)}
      </div>
      <div className="relative hidden border-t border-line bg-card px-6 py-4 lg:block">
        {fatos.length ? (
          <dl>
            {fatos.map(([rotulo, valor, formato, alerta]) => (
              <div key={rotulo} className="animate-fade-in flex items-baseline justify-between gap-4 py-2">
                <dt className="text-sm text-ink-2">{rotulo}</dt>
                <dd className="text-right">
                  <span className="text-[0.9375rem] font-bold tabular-nums"><NumeroVivo valor={valor} formato={formato} /></span>
                  {alerta && <span className="block text-xs text-danger">{alerta}</span>}
                </dd>
              </div>
            ))}
            {p.acimaDaRenda && <p className="animate-fade-in py-2 text-sm leading-relaxed text-ink-2">Renda acima do Minha Casa, Minha Vida. O resultado mostra Pró-Cotista e SBPE.</p>}
          </dl>
        ) : (
          <p className="text-sm leading-relaxed text-ink-2">Teto, juros, prazo e subsídio aparecem aqui conforme você responde.</p>
        )}
      </div>
    </aside>
  );
}

/** No celular, uma pergunta por vez; no computador, todas juntas. Nada do que é digitado aqui é salvo. */
export function Perguntas({ dados, onMudar, empreendimentos, onSimular }) {
  const [passo, setPasso] = useState(0);
  const [lado, setLado] = useState(1); // para onde a pergunta desliza no celular
  const [erros, setErros] = useState({});
  const titulos = useRef([]);
  const andou = useRef(false);
  const ultima = passo === PERGUNTAS.length - 1;

  useEffect(() => {
    if (andou.current && noCelular()) titulos.current[passo]?.focus();
    andou.current = true;
  }, [passo]);

  function irPara(proximo) {
    setLado(proximo < passo ? -1 : 1);
    setPasso(proximo);
  }

  function mudar(id, mudanca) {
    onMudar(mudanca);
    setErros((e) => ({ ...e, [id]: null }));
  }

  function escolherImovel(id) {
    const emp = empreendimentos.find((e) => String(e.id) === id);
    mudar("valorImovel", {
      empreendimentoId: id,
      ...(emp && {
        valorImovel: Number(emp.preco_min) || null,
        cidade: MUNICIPIOS_PE.some((m) => m.nome === emp.cidade) ? emp.cidade : dados.cidade,
      }),
    });
  }

  function continuar() {
    const p = PERGUNTAS[passo];
    const erro = oQueFalta(p, dados);
    if (erro) setErros((e) => ({ ...e, [p.id]: erro }));
    else irPara(passo + 1);
  }

  function enviar(e) {
    e.preventDefault();
    if (noCelular() && !ultima) return continuar();
    const novos = Object.fromEntries(PERGUNTAS.map((p) => [p.id, oQueFalta(p, dados)]));
    setErros(novos);
    const primeira = PERGUNTAS.findIndex((p) => novos[p.id]);
    if (primeira === -1) return onSimular();
    irPara(primeira);
    if (!noCelular()) titulos.current[primeira]?.focus();
  }

  // No celular, tocar em Sim ou Não já leva para a próxima pergunta.
  function escolher(p, valor) {
    mudar(p.id, { [p.id]: valor });
    if (noCelular() && !ultima) {
      setLado(1);
      window.setTimeout(() => setPasso((atual) => (atual === passo ? passo + 1 : atual)), 320);
    }
  }

  const imovel = empreendimentos.find((e) => String(e.id) === dados.empreendimentoId);
  const borda = (id) => (erros[id] ? "border-danger" : "border-line focus:border-gold");
  const campo = `${CAMPO} h-13`;

  return (
    <form onSubmit={enviar} noValidate autoComplete="off" className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-6">
      <div className="lg:order-last">
        <Painel dados={dados} passo={passo} empreendimento={imovel} />
      </div>

      <div>
        <div className="lg:space-y-5">
          {GRUPOS.map((g) => (
          <section key={g.titulo} className={`rounded-2xl border border-line bg-card p-5 lg:p-6 ${g.ids.includes(PERGUNTAS[passo].id) ? "" : "max-lg:hidden"}`}>
          <h2 className="mb-1 hidden text-lg font-bold tracking-tight lg:block">{g.titulo}</h2>
          <div className="lg:divide-y lg:divide-line-soft">
          {g.ids.map((id) => {
            const i = PERGUNTAS.findIndex((x) => x.id === id);
            const p = PERGUNTAS[i];
            const emLinha = p.opcoes || p.id !== "valorImovel";
            return (
              <fieldset key={p.id} aria-labelledby={`sim-${p.id}`} style={{ "--lado": lado }} className={`min-w-0 lg:py-5 lg:last:pb-0 ${i === passo ? "sim-entra" : "max-lg:hidden"}`}>
                <div className={emLinha ? "lg:grid lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-center lg:gap-8" : ""}>
                  <div>
                    <h3 id={`sim-${p.id}`} ref={(el) => { titulos.current[i] = el; }} tabIndex={-1} className={`text-[1.375rem] font-bold leading-tight tracking-tight outline-none! lg:text-[0.9375rem] lg:font-semibold lg:leading-snug ${p.id === "valorImovel" ? "lg:sr-only" : ""}`}>{p.titulo}</h3>
                    {p.ajuda && <p className="mt-1.5 text-sm text-ink-2 lg:mt-0.5">{p.ajuda}</p>}
                  </div>

                  <div className={`mt-5 ${emLinha ? "lg:mt-0" : "lg:mt-0"}`}>
                    {p.id === "valorImovel" && (
                      <div className="grid gap-4 lg:grid-cols-3">
                        <label className="block text-sm text-ink-2">
                          Empreendimento
                          <Lista value={dados.empreendimentoId} onChange={(e) => escolherImovel(e.target.value)} className={campo}>
                            <option value="">Outro imóvel</option>
                            {empreendimentos.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
                          </Lista>
                        </label>
                        <label className="block text-sm text-ink-2">
                          Valor do imóvel
                          <CampoMoeda valor={dados.valorImovel} onChange={(v) => mudar(p.id, { valorImovel: v })} className={`mt-1.5 h-13 ${borda(p.id)}`} aria-invalid={Boolean(erros[p.id])} />
                        </label>
                        <label className="block text-sm text-ink-2">
                          Cidade
                          <Lista value={dados.cidade} onChange={(e) => mudar(p.id, { cidade: e.target.value })} className={campo}>
                            {MUNICIPIOS_PE.map((m) => <option key={m.nome}>{m.nome}</option>)}
                          </Lista>
                        </label>
                        {imovel && (
                          <div className="animate-fade-in flex items-center gap-3.5 lg:col-span-3">
                            <FotoImovel src={imovel.capa_miniatura_url || imovel.capa_url} className="h-16 w-24" />
                            <p className="text-sm text-ink-2">Este é o preço da unidade mais barata. Troque pelo da unidade do cliente.</p>
                          </div>
                        )}
                      </div>
                    )}
                    {p.id === "renda" && <CampoMoeda valor={dados.renda} onChange={(v) => mudar(p.id, { renda: v })} className={`h-13 ${borda(p.id)}`} aria-label="Renda bruta da família" aria-invalid={Boolean(erros[p.id])} />}
                    {p.id === "nascimento" && (
                      <CampoData valor={dados.nascimento} onChange={(v) => mudar(p.id, { nascimento: v })} aria-label="Data de nascimento" aria-invalid={Boolean(erros[p.id])} className={`h-13 ${borda(p.id)}`} />
                    )}
                    {p.opcoes && (
                      <Escolha total={p.opcoes.length} escolhida={p.opcoes.findIndex(([valor]) => valor === dados[p.id])} className={`border bg-side ${erros[p.id] ? "border-danger" : "border-line"}`}>
                        {p.opcoes.map(([valor, rotulo]) => (
                          <label key={rotulo} className="relative flex min-h-14 cursor-pointer items-center justify-center rounded-xl px-3 text-center text-[0.9375rem] font-semibold text-ink-2 transition-colors duration-300 hover:text-ink has-checked:text-[#1a1408] has-focus-visible:outline-2 has-focus-visible:outline-gold lg:min-h-11 lg:text-sm">
                            <input type="radio" name={p.id} checked={dados[p.id] === valor} onChange={() => escolher(p, valor)} className="sr-only" />
                            {rotulo}
                          </label>
                        ))}
                      </Escolha>
                    )}
                    {erros[p.id] && <p role="alert" className="mt-2 text-sm text-danger">{erros[p.id]}</p>}
                  </div>
                </div>
              </fieldset>
            );
          })}
          </div>
          </section>
          ))}
        </div>

        {/* No celular o botão fica sempre à vista, logo acima da barra de atalhos. */}
        <div className="mt-5 flex gap-3 max-lg:sticky max-lg:bottom-[calc(4.875rem+env(safe-area-inset-bottom))] max-lg:z-10">
          {passo > 0 && (
            <button type="button" onClick={() => irPara(passo - 1)} aria-label="Voltar uma pergunta" className="grid size-14 shrink-0 place-items-center rounded-2xl border border-line text-ink-2 hover:text-ink lg:hidden">
              <Icon name="chevronLeft" className="size-5" />
            </button>
          )}
          <button type="submit" className="h-14 flex-1 rounded-2xl bg-gold-gradient px-8 text-base font-bold text-[#1a1408] transition hover:brightness-110">
            <span className="lg:hidden">{ultima ? "Simular" : "Continuar"}</span>
            <span className="max-lg:hidden">Simular financiamento</span>
          </button>
        </div>
      </div>
    </form>
  );
}
