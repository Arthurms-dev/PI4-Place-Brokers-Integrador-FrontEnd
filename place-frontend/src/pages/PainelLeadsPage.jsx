import { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { AtendimentoLead } from "@/components/leads/AtendimentoLead";
import { MensagemLead } from "@/components/leads/MensagemLead";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { FotoImovel } from "@/components/ui/FotoImovel";
import { useFotos } from "@/hooks/useFotos";
import { Icon } from "@/components/ui/Icon";
import { usePageTitle } from "@/hooks/usePageTitle";
import { tempoDesde } from "@/lib/atendimento";
import { cn } from "@/lib/cn";
import { proximoLote } from "@/lib/painelLeads";
import { carregarPainelLeads, pegarLead, salvarLimitesPainel } from "@/services/painelLeads";

const ATUALIZAR_A_CADA = 30 * 1000;

/** Quantos leads do painel o corretor ainda pode pegar hoje. */
function CotaDoDia({ pegos, limite }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-card px-4 py-2.5">
      <span className="flex gap-1.5" aria-hidden="true">
        {limite <= 6 && Array.from({ length: limite }, (_, i) => (
          <span key={i} className={cn("size-2.5 rounded-full", i < pegos ? "bg-gold" : "border border-gold/50")} />
        ))}
      </span>
      <span className="text-sm text-ink-2"><b className="font-semibold tabular-nums text-ink">{pegos} de {limite}</b> pegos hoje</span>
    </div>
  );
}

function LeadDoPainel({ lead, foto, ehCorretor, semCota, ocupado, onPegar }) {
  const e = lead.empreendimento;
  return (
    <li className="flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-3.5 sm:p-4">
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        <FotoImovel src={foto} className="size-20" />
        <div className="min-w-0">
          <h2 className="truncate text-base font-bold leading-snug tracking-tight">{e?.nome ?? "Interesse geral"}</h2>
          <p className="truncate text-sm text-ink-2">{e ? [e.bairro, e.cidade].filter(Boolean).join(", ") : "Sem empreendimento escolhido"}</p>
          <p className="mt-1 text-sm font-semibold text-gold">Sem atendimento {tempoDesde(lead.paradoDesde)}</p>
        </div>
      </div>
      {ehCorretor && (lead.eraSeu ? (
        <p className="flex min-h-11 items-center justify-center rounded-xl border border-dashed border-line px-3 text-center text-sm text-ink-3">Estava com você</p>
      ) : (
        <Button className="w-full" disabled={semCota || ocupado} onClick={() => onPegar(lead)}
          aria-label={`Peguei: ${e?.nome ?? "interesse geral"}, sem atendimento ${tempoDesde(lead.paradoDesde)}`}>
          Peguei
        </Button>
      ))}
    </li>
  );
}

/** Lead recém-pego: o contato aparece aqui mesmo, para ligar na hora. */
function LeadPego({ lead }) {
  const [retorno, setRetorno] = useState(null);
  return (
    <li className="animate-fade-up space-y-3 rounded-2xl border border-gold/60 bg-gold/10 p-4">
      <div>
        <p className="text-xs font-semibold text-gold">Agora é seu</p>
        <h2 className="mt-0.5 truncate font-semibold">{lead.nome}</h2>
        <p className="truncate text-sm text-ink-2">{lead.empreendimento?.nome ?? "Interesse geral"}</p>
      </div>
      <AtendimentoLead lead={lead} retorno={retorno} onRetorno={(_, r) => setRetorno(r)} />
      {lead.mensagem && <MensagemLead texto={lead.mensagem} />}
    </li>
  );
}

/** Limites do painel, para o admin e o diretor. Valem para toda a Place. */
function Limites({ limites, onSalvo }) {
  const [form, setForm] = useState({ dia: String(limites.dia), corretor: String(limites.corretor) });
  const [erros, setErros] = useState({});
  const [aviso, setAviso] = useState("");
  const [salvando, setSalvando] = useState(false);
  const mudou = Number(form.dia) !== limites.dia || Number(form.corretor) !== limites.corretor;

  async function salvar(ev) {
    ev.preventDefault();
    setSalvando(true);
    setErros({});
    setAviso("");
    try {
      onSalvo(await salvarLimitesPainel({ dia: Number(form.dia), corretor: Number(form.corretor) }));
      setAviso("Limites salvos.");
    } catch (e) {
      setErros({ ...e.fieldErrors, geral: Object.keys(e.fieldErrors ?? {}).length ? "" : e.message });
    } finally {
      setSalvando(false);
    }
  }

  const campo = (nome, rotulo, max) => (
    <label className="block text-sm text-ink-2">
      {rotulo}
      <input type="number" inputMode="numeric" min={1} max={max} value={form[nome]} aria-invalid={Boolean(erros[nome])}
        onChange={(e) => { setForm((f) => ({ ...f, [nome]: e.target.value })); setAviso(""); }}
        className={cn("mt-1.5 h-11 w-full rounded-xl border bg-card-2 px-3.5 text-base tabular-nums text-ink outline-none focus:border-gold scheme-dark sm:text-sm", erros[nome] ? "border-danger" : "border-line")} />
      {erros[nome] && <span className="mt-1 block text-xs text-danger">{erros[nome]}</span>}
    </label>
  );

  return (
    <Card>
      <CardHeader title="Limites do painel" description="Valem para toda a Place. O que passar do limite do dia sai no dia seguinte." />
      <form onSubmit={salvar} noValidate className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-start">
        {campo("dia", "Leads publicados por dia", 500)}
        {campo("corretor", "Leads que cada corretor pega por dia", 50)}
        <Button type="submit" disabled={salvando || !mudou} className="sm:mt-[1.625rem]">{salvando ? "Salvando..." : "Salvar limites"}</Button>
      </form>
      {erros.geral && <p role="alert" className="mt-3 text-sm text-danger">{erros.geral}</p>}
      {aviso && <p role="status" className="mt-3 text-sm text-ok">{aviso}</p>}
    </Card>
  );
}

/** Painel de leads parados. O corretor pega; admin e diretor acompanham e mudam os limites. */
export default function PainelLeadsPage() {
  usePageTitle("Painel de leads");
  const ehCorretor = useOutletContext().user.cargo === "corretor";
  const fotoDe = useFotos();
  const [painel, setPainel] = useState(null);
  const [pegos, setPegos] = useState([]);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const atualizar = useCallback(async () => {
    if (document.visibilityState === "hidden") return;
    setPainel(await carregarPainelLeads());
  }, []);

  // Outro corretor pode pegar a qualquer momento: a lista se atualiza sozinha enquanto a tela está aberta.
  useEffect(() => {
    atualizar().catch((e) => setErro(e.message));
    const rodar = () => atualizar().catch(() => {});
    const t = setInterval(rodar, ATUALIZAR_A_CADA);
    document.addEventListener("visibilitychange", rodar);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", rodar);
    };
  }, [atualizar]);

  async function pegar(lead) {
    setOcupado(true);
    setErro("");
    try {
      const meu = await pegarLead(lead.id);
      setPegos((lista) => [meu, ...lista]);
    } catch (e) {
      setErro(e.message);
    }
    await atualizar().catch(() => {});
    setOcupado(false);
  }

  if (!painel) return <div className="grid min-h-[50vh] place-items-center text-ink-2">{erro || "Carregando o painel…"}</div>;

  const { leads, limites, pegosHoje } = painel;
  const semCota = ehCorretor && pegosHoje >= limites.corretor;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="pb-page-title">Painel de leads</h1>
          <p className="mt-1 max-w-[60ch] text-sm text-ink-2">
            {ehCorretor ? "Clientes esperando um corretor. Quem pegar primeiro fica com o lead, e o contato aparece na hora." : "Leads que ficaram 72 horas sem atendimento. Os corretores veem esta mesma lista, sem os dados do cliente."}
          </p>
        </div>
        {ehCorretor && <CotaDoDia pegos={pegosHoje} limite={limites.corretor} />}
      </header>

      {erro && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">{erro}</p>}

      {pegos.length > 0 && (
        <section aria-label="Leads que você pegou agora" className="space-y-2">
          <ul className="grid gap-3 lg:grid-cols-2">{pegos.map((l) => <LeadPego key={l.id} lead={l} />)}</ul>
          <Link to="/corretor/leads" className="inline-flex min-h-11 items-center gap-1.5 text-sm text-gold hover:underline">
            Abrir em Meus leads <Icon name="arrowRight" className="size-3.5" />
          </Link>
        </section>
      )}

      {!ehCorretor && <Limites limites={limites} onSalvo={(novos) => setPainel((p) => ({ ...p, limites: novos }))} />}

      <section aria-label="Leads no painel" className="space-y-3">
        <p className="text-sm text-ink-2">
          <b className="font-semibold text-ink">{leads.length === 1 ? "1 lead disponível" : `${leads.length} leads disponíveis`}</b>, próximo lote {proximoLote(new Date(), painel.feriados)}
        </p>
        {semCota && leads.length > 0 && (
          <p className="rounded-xl border border-gold/40 bg-gold/10 px-4 py-3 text-sm text-gold">Você já pegou os {limites.corretor} leads de hoje. Amanhã pode pegar de novo.</p>
        )}
        {leads.length === 0 ? (
          <EmptyState>Nenhum lead no painel agora.</EmptyState>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {leads.map((l) => <LeadDoPainel key={l.id} lead={l} foto={fotoDe(l.empreendimento)} ehCorretor={ehCorretor} semCota={semCota} ocupado={ocupado} onPegar={pegar} />)}
          </ul>
        )}
      </section>
    </div>
  );
}
