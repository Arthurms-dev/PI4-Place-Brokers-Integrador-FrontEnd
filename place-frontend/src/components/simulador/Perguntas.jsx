import { useEffect, useRef, useState } from "react";
import { CAMPO } from "@/components/admin/equipe/ui";
import { CampoMoeda } from "@/components/simulador/CampoMoeda";
import { CenaRecife } from "@/components/simulador/CenaRecife";
import { Predio } from "@/components/simulador/PredioDoValor";
import { Icon } from "@/components/ui/Icon";
import { hojeISO, previa } from "@/lib/simulador/calculo";
import { MUNICIPIOS_PE } from "@/lib/simulador/municipiosPE";
import { porcento, reais } from "@/lib/simulador/texto";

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

const oQueFalta = (p, dados) => (p.opcoes ? dados[p.id] == null && "Escolha uma opção." : p.falta(dados)) || null;
const noCelular = () => Boolean(window.matchMedia?.("(max-width: 1023px)")?.matches);

/** O prédio acende conforme as respostas chegam e já mostra o que dá para saber. */
function Painel({ dados, empreendimento, passo }) {
  const respondidas = PERGUNTAS.filter((p) => !oQueFalta(p, dados)).length;
  const acesas = Math.round((respondidas / PERGUNTAS.length) * 100);
  const p = previa(dados);
  const passou = p.teto != null && dados.valorImovel > p.teto;
  const fatos = [
    ["Teto do imóvel", p.teto == null ? null : reais(p.teto), passou && "O imóvel passa do teto."],
    ["Juros", p.juros == null ? null : `${porcento(p.juros)} ao ano`],
    ["Prazo máximo", p.prazo == null ? null : `${p.prazo} meses`],
    ["Subsídio do FGTS", p.subsidio == null ? null : reais(p.subsidio)],
  ];

  return (
    <aside className="relative overflow-hidden rounded-3xl lg:sticky lg:top-24 lg:self-start">
      <CenaRecife className="absolute inset-x-0 top-0 h-36 w-full lg:h-[25rem]" />
      <div className="relative flex h-36 items-start justify-between p-5 lg:h-[25rem] lg:p-6">
        <div className="max-w-[60%] lg:max-w-none">
          <p className="text-[13px] text-[#dfe7f4] lg:hidden" aria-live="polite">Pergunta {passo + 1} de {PERGUNTAS.length}</p>
          <p className="text-lg font-bold leading-snug text-white lg:text-xl">{empreendimento ?? "Imóvel do cliente"}</p>
          {dados.valorImovel && <p className="text-sm tabular-nums text-[#dfe7f4]">{reais(dados.valorImovel)}</p>}
        </div>
        <Predio corDa={(n) => (n < acesas ? "#e9ad5a" : null)} className="absolute bottom-0 right-6 h-32 w-auto lg:inset-x-0 lg:mx-auto lg:h-72" />
      </div>
      <dl className="relative hidden border-t border-line bg-card px-6 py-3 lg:block">
        {fatos.map(([rotulo, valor, alerta]) => (
          <div key={rotulo} className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="text-[13px] text-ink-2">{rotulo}</dt>
            <dd className="text-right">
              {valor ? <span className="text-[15px] font-bold tabular-nums">{valor}</span> : <span className="text-[13px] text-ink-3">aguardando respostas</span>}
              {alerta && <span className="block text-xs text-danger">{alerta}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </aside>
  );
}

/** No celular, uma pergunta por vez; no computador, todas juntas. Nada do que é digitado aqui é salvo. */
export function Perguntas({ dados, onMudar, empreendimentos, onSimular }) {
  const [passo, setPasso] = useState(0);
  const [erros, setErros] = useState({});
  const titulos = useRef([]);
  const andou = useRef(false);
  const ultima = passo === PERGUNTAS.length - 1;

  useEffect(() => {
    if (andou.current && noCelular()) titulos.current[passo]?.focus();
    andou.current = true;
  }, [passo]);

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
    else setPasso(passo + 1);
  }

  function enviar(e) {
    e.preventDefault();
    if (noCelular() && !ultima) return continuar();
    const novos = Object.fromEntries(PERGUNTAS.map((p) => [p.id, oQueFalta(p, dados)]));
    setErros(novos);
    const primeira = PERGUNTAS.findIndex((p) => novos[p.id]);
    if (primeira === -1) return onSimular();
    setPasso(primeira);
    if (!noCelular()) titulos.current[primeira]?.focus();
  }

  const borda = (id) => (erros[id] ? "border-danger" : "border-line focus:border-gold");
  const campo = `${CAMPO} h-13`;

  return (
    <form onSubmit={enviar} noValidate autoComplete="off" className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-10">
      <div className="lg:order-last">
        <Painel dados={dados} passo={passo} empreendimento={empreendimentos.find((e) => String(e.id) === dados.empreendimentoId)?.nome} />
      </div>

      <div>
        <div className="lg:divide-y lg:divide-line-soft">
          {PERGUNTAS.map((p, i) => {
            const emLinha = p.opcoes || p.id !== "valorImovel";
            return (
              <fieldset key={p.id} aria-labelledby={`sim-${p.id}`} className={`min-w-0 lg:py-6 lg:first:pt-0 ${i === passo ? "" : "max-lg:hidden"}`}>
                <div className={emLinha ? "lg:grid lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-center lg:gap-8" : ""}>
                  <div>
                    <h2 id={`sim-${p.id}`} ref={(el) => { titulos.current[i] = el; }} tabIndex={-1} className="text-[22px] font-bold leading-tight tracking-tight outline-none lg:text-[17px] lg:leading-snug">{p.titulo}</h2>
                    {p.ajuda && <p className="mt-1.5 text-sm text-ink-2 lg:mt-1 lg:text-[13px]">{p.ajuda}</p>}
                  </div>

                  <div className={`mt-5 ${emLinha ? "lg:mt-0" : "lg:mt-4"}`}>
                    {p.id === "valorImovel" && (
                      <div className="grid gap-4 lg:grid-cols-3">
                        <label className="block text-[13px] text-ink-2">
                          Empreendimento
                          <select value={dados.empreendimentoId} onChange={(e) => escolherImovel(e.target.value)} className={`${campo} mt-1.5 border-line focus:border-gold`}>
                            <option value="">Outro imóvel</option>
                            {empreendimentos.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
                          </select>
                        </label>
                        <label className="block text-[13px] text-ink-2">
                          Valor do imóvel
                          <CampoMoeda valor={dados.valorImovel} onChange={(v) => mudar(p.id, { valorImovel: v })} className={`mt-1.5 h-13 ${borda(p.id)}`} aria-invalid={Boolean(erros[p.id])} />
                        </label>
                        <label className="block text-[13px] text-ink-2">
                          Cidade
                          <select value={dados.cidade} onChange={(e) => mudar(p.id, { cidade: e.target.value })} className={`${campo} mt-1.5 border-line focus:border-gold`}>
                            {MUNICIPIOS_PE.map((m) => <option key={m.nome}>{m.nome}</option>)}
                          </select>
                        </label>
                        {dados.empreendimentoId && <p className="text-[13px] text-ink-2 lg:col-span-3">Este é o preço da unidade mais barata. Troque pelo da unidade do cliente.</p>}
                      </div>
                    )}
                    {p.id === "renda" && <CampoMoeda valor={dados.renda} onChange={(v) => mudar(p.id, { renda: v })} className={`h-13 ${borda(p.id)}`} aria-label="Renda bruta da família" aria-invalid={Boolean(erros[p.id])} />}
                    {p.id === "nascimento" && (
                      <input type="date" autoComplete="off" value={dados.nascimento} max={hojeISO()} onChange={(e) => mudar(p.id, { nascimento: e.target.value })}
                        aria-label="Data de nascimento" aria-invalid={Boolean(erros[p.id])} className={`${campo} ${borda(p.id)}`} />
                    )}
                    {p.opcoes && (
                      <div className={`grid grid-cols-2 gap-1 rounded-2xl border bg-side p-1 ${erros[p.id] ? "border-danger" : "border-line"}`}>
                        {p.opcoes.map(([valor, rotulo]) => (
                          <label key={rotulo} className="flex min-h-14 cursor-pointer items-center justify-center rounded-xl px-3 text-center text-[15px] font-semibold text-ink-2 transition-colors hover:text-ink has-checked:bg-white has-checked:text-[#0b203b] has-focus-visible:outline-2 has-focus-visible:outline-gold lg:min-h-11 lg:text-sm">
                            <input type="radio" name={p.id} checked={dados[p.id] === valor} onChange={() => mudar(p.id, { [p.id]: valor })} className="sr-only" />
                            {rotulo}
                          </label>
                        ))}
                      </div>
                    )}
                    {erros[p.id] && <p role="alert" className="mt-2 text-[13px] text-danger">{erros[p.id]}</p>}
                  </div>
                </div>
              </fieldset>
            );
          })}
        </div>

        <div className="mt-7 flex gap-3 lg:mt-2">
          {passo > 0 && (
            <button type="button" onClick={() => setPasso(passo - 1)} aria-label="Voltar uma pergunta" className="grid size-14 shrink-0 place-items-center rounded-2xl border border-line text-ink-2 hover:text-ink lg:hidden">
              <Icon name="chevronLeft" className="size-5" />
            </button>
          )}
          <button type="submit" className="h-14 flex-1 rounded-2xl bg-gold-gradient px-8 text-base text-[#1a1408] transition hover:brightness-110">
            <span className="lg:hidden">{ultima ? "Simular" : "Continuar"}</span>
            <span className="max-lg:hidden">Simular financiamento</span>
          </button>
        </div>
      </div>
    </form>
  );
}
