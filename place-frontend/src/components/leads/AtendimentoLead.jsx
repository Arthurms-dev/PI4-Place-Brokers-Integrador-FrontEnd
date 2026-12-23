import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { PARCEIRO_PRONTOS, pedeProntoOuUsado } from "@/lib/prontosEUsados";
import { querVenderImovel } from "@/lib/vendaImovel";
import { registrarAtividade } from "@/services/leadAtividades";
import {
  atalhosLembrete,
  baixarIcsLembrete,
  formatarTelefone,
  linkLigar,
  linkWhatsApp,
  paraCampoDataHora,
} from "@/lib/atendimento";

const quandoTexto = (iso) =>
  new Date(iso).toLocaleString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** Atualiza a cada 30 s, para o "há X min" do lead novo andar sozinho. */
export function useAgora() {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setAgora(new Date()), 30000);
    return () => clearInterval(t);
  }, []);
  return agora;
}

function LembreteFolha({ lead, onClose, onSalvo }) {
  const [quando, setQuando] = useState("");
  const [nota, setNota] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [salvo, setSalvo] = useState(null);
  const atalhos = atalhosLembrete();

  useEffect(() => {
    const aoTeclar = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", aoTeclar);
    const rolagem = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", aoTeclar);
      document.body.style.overflow = rolagem;
    };
  }, [onClose]);

  async function salvar(e) {
    e.preventDefault();
    if (!quando) return setErro("Escolha quando retornar.");
    const data = new Date(quando);
    if (data <= new Date()) return setErro("Escolha um horário daqui pra frente.");
    setSalvando(true);
    setErro("");
    try {
      const atividade = await registrarAtividade(lead.id, {
        tipo: "observacao",
        descricao: nota.trim(), // sem nota, a API grava a frase padrão
        proximoContatoEm: data.toISOString(),
      });
      const retorno = { atividadeId: atividade.id, leadId: lead.id, proximoContatoEm: atividade.proximoContatoEm, nota: atividade.descricao, atrasado: false };
      setSalvo(retorno);
      onSalvo(retorno);
    } catch (err) {
      setErro(err.message);
    } finally {
      setSalvando(false);
    }
  }

  const campo = "h-12 w-full rounded-xl border border-line bg-card-2 px-3.5 text-base text-ink outline-none focus:border-gold scheme-dark sm:text-sm";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="animate-fade-up max-h-[94dvh] w-full space-y-4 overflow-y-auto rounded-t-3xl border border-line bg-card p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:max-w-md sm:rounded-3xl sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">Lembrete de retorno</h2>
            <p className="truncate text-[15px] text-ink-2">{lead.nome}{lead.empreendimento?.nome ? ` · ${lead.empreendimento.nome}` : ""}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar" className="grid size-11 shrink-0 place-items-center rounded-full border border-line text-ink-2 hover:border-gold hover:text-ink">
            <Icon name="x" className="size-5" />
          </button>
        </div>

        {salvo ? (
          <div className="space-y-3" role="status">
            <p className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 text-[15px] text-emerald-200">
              Lembrete salvo para <b>{quandoTexto(salvo.proximoContatoEm)}</b>. Ele aparece no seu Início e no histórico do cliente.
            </p>
            <button
              type="button"
              onClick={() => baixarIcsLembrete({ id: salvo.atividadeId, nome: lead.nome, telefone: lead.telefone, empreendimento: lead.empreendimento?.nome, nota: salvo.nota, quando: salvo.proximoContatoEm })}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gold-gradient text-sm font-semibold text-[#1a1408] hover:brightness-110"
            >
              <Icon name="bell" className="size-4.5" /> Pôr alarme no celular
            </button>
            <p className="text-center text-sm text-ink-3">Abre no calendário do celular e toca na hora marcada, mesmo com o site fechado.</p>
            <button type="button" onClick={onClose} className="h-11 w-full rounded-xl border border-line text-sm text-ink-2 hover:text-ink">Fechar</button>
          </div>
        ) : (
          <form onSubmit={salvar} noValidate className="space-y-3.5">
            <div className="flex flex-wrap gap-2">
              {atalhos.map((a) => (
                <button key={a.rotulo} type="button" onClick={() => setQuando(paraCampoDataHora(a.data))}
                  aria-pressed={quando === paraCampoDataHora(a.data)}
                  className={`h-11 rounded-full border px-4 text-[15px] ${quando === paraCampoDataHora(a.data) ? "border-gold bg-gold/15 text-gold" : "border-line text-ink-2 hover:text-ink"}`}>
                  {a.rotulo}
                </button>
              ))}
            </div>
            <label className="block text-sm text-ink-2">
              Dia e hora
              <input type="datetime-local" value={quando} min={paraCampoDataHora(new Date())} onChange={(e) => setQuando(e.target.value)} className={`${campo} mt-1.5`} />
            </label>
            <label className="block text-sm text-ink-2">
              Nota (opcional)
              <input value={nota} onChange={(e) => setNota(e.target.value)} maxLength={300} placeholder="Ex.: pediu para ligar depois do almoço" className={`${campo} mt-1.5`} />
            </label>
            {erro && <p role="alert" className="text-sm text-danger">{erro}</p>}
            <button type="submit" disabled={salvando} className="h-12 w-full rounded-xl bg-gold-gradient text-sm font-semibold text-[#1a1408] hover:brightness-110 disabled:opacity-60">
              {salvando ? "Salvando..." : "Salvar lembrete"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

/**
 * Registra a ligação ou a conversa no histórico (de onde sai o tempo de retorno)
 * e tira o lead de "Novo".
 */
export function useContato(lead, onIniciarAtendimento) {
  const ultimoRegistro = useRef(0);
  return function registrarContato(tipo) {
    if (Date.now() - ultimoRegistro.current < 2 * 60 * 1000) return; // evita duplicar com toques seguidos
    ultimoRegistro.current = Date.now();
    registrarAtividade(lead.id, {
      tipo,
      descricao: tipo === "ligacao" ? "Ligou para o cliente pelo app." : "Abriu a conversa no WhatsApp pelo app.",
    }).catch(() => {});
    if (lead.status === "novo") onIniciarAtendimento?.(lead);
  };
}

/** Falar com o cliente: número fácil de copiar, WhatsApp, ligar e lembrete de retorno. */
export function AtendimentoLead({ lead, retorno, onIniciarAtendimento, onRetorno }) {
  const [copiado, setCopiado] = useState(false);
  const [lembrete, setLembrete] = useState(false);
  const registrarContato = useContato(lead, onIniciarAtendimento);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(formatarTelefone(lead.telefone));
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    } catch {
      /* sem permissão: o número continua selecionável para copiar segurando */
    }
  }

  const botao = "inline-flex h-13 items-center justify-center gap-2.5 whitespace-nowrap rounded-2xl px-5 text-base font-bold transition hover:brightness-110";

  return (
    <div className="space-y-4">
      {lead.telefone && (
        <div className="flex items-center justify-between gap-3">
          <span className="select-all text-[1.375rem] font-bold tabular-nums tracking-tight text-ink" title="Segure para copiar">
            {formatarTelefone(lead.telefone)}
          </span>
          <button type="button" onClick={copiar} className="h-11 shrink-0 text-[15px] text-ink-2 underline decoration-line underline-offset-4 hover:text-ink">
            {copiado ? "Copiado!" : "Copiar"}
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
        {lead.telefone && (<>
        <a href={linkWhatsApp(lead.telefone)} target="_blank" rel="noreferrer" onClick={() => registrarContato("whatsapp")} className={`${botao} col-span-2 bg-[#25D366] text-[#06210f] sm:flex-1`}>
          <Icon name="messageCircle" className="size-5" /> Chamar no WhatsApp
        </a>
        <a href={linkLigar(lead.telefone)} onClick={() => registrarContato("ligacao")} className={`${botao} bg-white text-[#0b203b]`}>
          <Icon name="phone" className="size-5" /> Ligar
        </a>
        </>)}
        <button type="button" onClick={() => setLembrete(true)} className={`${botao} border border-line text-ink hover:border-gold`}>
          <Icon name="bell" className="size-5" /> Lembrete
        </button>
      </div>
      {retorno && <p className="text-[15px] text-gold">Retornar {quandoTexto(retorno.proximoContatoEm)}</p>}

      {pedeProntoOuUsado(lead.mensagem) && (
        <a href={PARCEIRO_PRONTOS.url} target="_blank" rel="noreferrer"
          className="flex min-h-11 items-center gap-2.5 rounded-xl border border-gold/40 bg-gold/10 px-4 py-3 text-[15px] leading-snug text-ink transition-colors hover:border-gold">
          <Icon name="search" className="size-4.5 shrink-0 text-gold" />
          <span className="min-w-0 flex-1">Pediu pronto ou usado fora do catálogo. Procurar no <b>{PARCEIRO_PRONTOS.nome}</b> (parceiro)</span>
          <Icon name="arrowRight" className="size-4 shrink-0 text-gold" />
        </a>
      )}

      {querVenderImovel(lead.mensagem) && (
        <p className="flex min-h-11 items-center gap-2.5 rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-4 py-3 text-[15px] leading-snug text-ink">
          <Icon name="home" className="size-4.5 shrink-0 text-emerald-300" />
          <span className="min-w-0 flex-1"><b>Captação:</b> o cliente quer vender o imóvel. Ligue e combine a avaliação.</span>
        </p>
      )}

      {lembrete && (
        <LembreteFolha
          lead={lead}
          onClose={() => setLembrete(false)}
          onSalvo={(r) => {
            onRetorno?.(lead, r);
            if (lead.status === "novo") onIniciarAtendimento?.(lead);
          }}
        />
      )}
    </div>
  );
}
