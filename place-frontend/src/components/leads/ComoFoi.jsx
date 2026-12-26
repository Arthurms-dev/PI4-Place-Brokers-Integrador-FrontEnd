import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { EncerrarLead } from "@/components/leads/EncerrarLead";
import { atalhosLembrete, paraCampoDataHora } from "@/lib/atendimento";
import { ABRIU_CONTATO, avisarResposta, contatoPendente, limparContato } from "@/lib/contatoPendente";
import { passosQueFaltam, respostaDaConversa } from "@/lib/etapasLead";
import { registrarAtividade } from "@/services/leadAtividades";

// O segundo item é a etapa que o cliente alcança; "Vai pensar" é conversa, mas não é avanço.
const COMBINADOS = [["Quer visitar", "interesse"], ["Pediu simulação", "interesse"], ["Vai mandar documentos", "documentos"], ["Vai pensar"]];
// Tempo para o WhatsApp ou o telefone abrir antes de a pergunta aparecer por baixo.
const ESPERA_MS = 1500;

const TITULOS = {
  conversei: "O que ficou combinado?",
  retorno: "Quando retornar?",
  saida: "Por que encerrar?",
};

/**
 * Pergunta ao corretor como foi o contato, quando ele volta do WhatsApp ou da ligação.
 * Fica na área do corretor inteira, para valer em qualquer tela que tenha os botões de contato.
 * Abre por cima da ficha do lead (z-50), que no celular ocupa a tela toda.
 */
export function ComoFoi() {
  const [contato, setContato] = useState(null);
  const [passo, setPasso] = useState("pergunta");
  const [nota, setNota] = useState("");
  const [quando, setQuando] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [feito, setFeito] = useState(null);

  const fechar = useCallback(() => {
    limparContato();
    setContato(null);
  }, []);

  useEffect(() => {
    let espera;
    const perguntar = () => {
      const pendente = contatoPendente();
      if (!pendente || document.visibilityState === "hidden") return;
      setContato((atual) => {
        if (atual?.id === pendente.id) return atual;
        setPasso(pendente.direto ? "conversei" : "pergunta");
        setNota("");
        setQuando("");
        setErro("");
        setFeito(null);
        return pendente;
      });
    };
    const abriu = (e) => {
      clearTimeout(espera);
      if (e.detail?.direto) return perguntar();
      espera = setTimeout(perguntar, ESPERA_MS);
    };
    perguntar();
    window.addEventListener(ABRIU_CONTATO, abriu);
    document.addEventListener("visibilitychange", perguntar);
    return () => {
      clearTimeout(espera);
      window.removeEventListener(ABRIU_CONTATO, abriu);
      document.removeEventListener("visibilitychange", perguntar);
    };
  }, []);

  useEffect(() => {
    if (!contato) return undefined;
    const aoTeclar = (e) => e.key === "Escape" && fechar();
    document.addEventListener("keydown", aoTeclar);
    const rolagem = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", aoTeclar);
      document.body.style.overflow = rolagem;
    };
  }, [contato, fechar]);

  useEffect(() => {
    if (!feito) return undefined;
    const t = setTimeout(fechar, feito.detalhe ? 7000 : 2200);
    return () => clearTimeout(t);
  }, [feito, fechar]);

  if (!contato) return null;

  async function registrar(dados, mensagem) {
    setSalvando(true);
    setErro("");
    try {
      const atividade = await registrarAtividade(contato.id, { tipo: contato.tipo, ...dados });
      avisarResposta(contato.id, dados.resultado === "conversou");
      setFeito(mensagem ? { titulo: mensagem } : respostaDaConversa(atividade));
    } catch (e) {
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  }
  const conversou = (descricao, { etapa, proximoContatoEm } = {}) => registrar({ resultado: "conversou", descricao, etapa, proximoContatoEm });

  const ligou = contato.tipo === "ligacao";
  const campo = "h-12 w-full rounded-xl border border-line bg-card-2 px-3.5 text-base text-ink outline-none focus:border-gold scheme-dark sm:text-sm";
  const opcaoBase = "h-12 rounded-xl border px-3 text-sm font-medium transition-colors hover:border-gold hover:text-gold disabled:opacity-60";
  const opcao = `${opcaoBase} border-line text-ink`;
  const resposta = "flex h-[5.5rem] flex-col items-center justify-center gap-2 rounded-2xl text-base font-semibold transition disabled:opacity-60";

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/65 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && fechar()}>
      <div role="dialog" aria-modal="true" aria-labelledby="como-foi"
        className="animate-fade-up max-h-[94dvh] w-full space-y-4 overflow-y-auto rounded-t-3xl border border-line bg-card p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:max-w-md sm:rounded-3xl sm:p-7">
        {feito ? (
          <div role="status" className="flex items-start gap-3 py-5">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-emerald-300"><Icon name="check" className="size-5" /></span>
            <div className="min-w-0 self-center">
              <p className="text-base font-semibold">{feito.titulo}</p>
              {feito.detalhe && <p className="mt-1 text-sm leading-relaxed text-ink-2">{feito.detalhe}</p>}
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                {passo !== "pergunta" && !(contato.direto && passo === "conversei") && (
                  <button type="button" onClick={() => { setErro(""); setPasso(passo === "retorno" ? "conversei" : "pergunta"); }} className="-ml-1 mb-1 inline-flex min-h-11 items-center gap-1 text-sm text-gold hover:underline">
                    <Icon name="chevronLeft" className="size-4" /> Voltar
                  </button>
                )}
                <h2 id="como-foi" className="text-xl font-bold leading-snug tracking-tight">
                  {TITULOS[passo] ?? `Como foi com ${contato.nome ?? "o cliente"}?`}
                </h2>
                {contato.direto && passo === "conversei" && contato.nome && <p className="mt-1 text-sm text-ink-2">Com {contato.nome}</p>}
                {passo === "pergunta" && <p className="mt-1 text-sm text-ink-2">Só a conversa recomeça as 72 horas do lead.</p>}
              </div>
              <button type="button" onClick={fechar} aria-label="Responder depois" className="grid size-11 shrink-0 place-items-center rounded-full border border-line text-ink-2 hover:border-gold hover:text-ink">
                <Icon name="x" className="size-5" />
              </button>
            </div>

            {passo === "pergunta" && (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <button type="button" autoFocus disabled={salvando} onClick={() => setPasso("conversei")} className={`${resposta} bg-gold-gradient text-[#1a1408] hover:brightness-110`}>
                    <Icon name="messageCircle" className="size-6" /> Conversei
                  </button>
                  <button type="button" disabled={salvando} onClick={() => registrar({ resultado: "nao_atendeu" }, "Tentativa anotada. O prazo continua correndo.")}
                    className={`${resposta} border border-line bg-white/[0.04] text-ink hover:border-gold`}>
                    <Icon name="clock" className="size-6 text-ink-2" /> {ligou ? "Não atendeu" : "Não respondeu"}
                  </button>
                </div>
                <button type="button" onClick={() => setPasso("saida")} className="mx-auto flex min-h-11 items-center text-sm text-ink-2 underline-offset-4 hover:text-ink hover:underline">
                  Desistiu ou o número está errado
                </button>
              </>
            )}

            {passo === "conversei" && (
              <>
                {contato.precisaAvancar && (
                  <p className="rounded-xl border border-gold/35 bg-gold/10 px-3.5 py-3 text-sm leading-relaxed">
                    Já foram 2 conversas sem avançar. Agora o prazo só recomeça se o cliente {passosQueFaltam(contato.etapas)}.
                  </p>
                )}
                <div className="grid grid-cols-2 gap-2">
                  {COMBINADOS.map(([c, etapa]) => <button key={c} type="button" disabled={salvando} onClick={() => conversou(`${c}.`, { etapa })} className={etapa && etapa === contato.etapa ? `${opcaoBase} border-gold bg-gold/15 text-gold` : opcao}>{c}</button>)}
                  <button type="button" disabled={salvando} onClick={() => setPasso("retorno")} className={`${opcao} col-span-2 inline-flex items-center justify-center gap-2`}>
                    <Icon name="bell" className="size-4" /> Pediu para retornar
                  </button>
                </div>
                <form onSubmit={(e) => { e.preventDefault(); conversou(nota.trim()); }} className="flex gap-2">
                  <input value={nota} onChange={(e) => setNota(e.target.value)} maxLength={300} aria-label="Outra coisa" placeholder="Ou escreva em poucas palavras" className={campo} />
                  <button type="submit" disabled={salvando || nota.trim().length < 5} className="h-12 shrink-0 rounded-xl bg-gold-gradient px-5 text-sm font-semibold text-[#1a1408] disabled:opacity-40">Salvar</button>
                </form>
              </>
            )}

            {passo === "retorno" && (
              <form onSubmit={(e) => { e.preventDefault(); conversou("Combinou retorno com o cliente.", { proximoContatoEm: new Date(quando).toISOString() }); }} className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {atalhosLembrete().map((a) => {
                    const valor = paraCampoDataHora(a.data);
                    return (
                      <button key={a.rotulo} type="button" onClick={() => setQuando(valor)} aria-pressed={quando === valor}
                        className={`h-11 rounded-full border px-4 text-sm ${quando === valor ? "border-gold bg-gold/15 text-gold" : "border-line text-ink-2 hover:text-ink"}`}>
                        {a.rotulo}
                      </button>
                    );
                  })}
                </div>
                <input type="datetime-local" aria-label="Dia e hora do retorno" value={quando} min={paraCampoDataHora(new Date())} onChange={(e) => setQuando(e.target.value)} className={campo} />
                <button type="submit" disabled={salvando || !quando} className="h-12 w-full rounded-xl bg-gold-gradient text-sm font-semibold text-[#1a1408] hover:brightness-110 disabled:opacity-50">
                  {salvando ? "Salvando..." : "Marcar retorno"}
                </button>
              </form>
            )}

            {passo === "saida" && <EncerrarLead leadId={contato.id} onFeito={() => setFeito({ titulo: "Lead encerrado. O seu gerente foi avisado." })} />}

            {erro && <p role="alert" className="text-sm text-danger">{erro}</p>}
          </>
        )}
      </div>
    </div>
  );
}
