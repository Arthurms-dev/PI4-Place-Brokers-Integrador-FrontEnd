import { useCallback, useEffect, useState } from "react";
import { CAMPO, Campo, Vazio } from "@/components/admin/equipe/ui";
import { formatarTelefone } from "@/lib/atendimento";
import { SEGMENTOS } from "@/lib/precoCatalogo";
import { usePageTitle } from "@/hooks/usePageTitle";
import { gerarBase, listarBases } from "@/services/bases";
import { listarEmpreendimentos } from "@/services/empreendimentos";

/** Hoje em Recife, no formato do campo de data (AAAA-MM-DD). */
const hojeIso = () => new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
const dia = (iso) => iso.split("-").reverse().join("/");
const diaHora = (iso) => new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
const quantos = (n) => `${n} ${n === 1 ? "lead" : "leads"}`;

/** Diretor (diretoria) ou gerente (equipe) gera a lista de leads para uma campanha e imprime. */
export default function BasesPage() {
  usePageTitle("Base para campanha");
  const [empreendimentos, setEmpreendimentos] = useState([]);
  const [f, setF] = useState(() => ({ campanha: "", foco: "", de: `${hojeIso().slice(0, 4)}-01-01`, ate: hojeIso() }));
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState("");
  const [gerando, setGerando] = useState(false);
  const [base, setBase] = useState(null);
  const [geradas, setGeradas] = useState([]);

  const carregarGeradas = useCallback(() => listarBases().then(setGeradas).catch((e) => setErroGeral(e.message)), []);
  useEffect(() => {
    listarEmpreendimentos().then((l) => setEmpreendimentos([...l].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")))).catch(() => {});
    carregarGeradas();
  }, [carregarGeradas]);

  const set = (campo) => (e) => setF((s) => ({ ...s, [campo]: e.target.value }));
  const classe = (c) => `${CAMPO} ${erros[c] ? "border-danger" : "border-line focus:border-gold"}`;

  async function gerar(ev) {
    ev.preventDefault();
    setErros({});
    setErroGeral("");
    setBase(null);
    setGerando(true);
    const [tipo, valor] = f.foco.split(":");
    try {
      const { leads } = await gerarBase({
        campanha: f.campanha.trim(), de: f.de, ate: f.ate,
        empreendimentoId: tipo === "emp" ? valor : null, segmento: tipo === "seg" ? valor : null,
      });
      setBase({
        leads, campanha: f.campanha.trim(), de: f.de, ate: f.ate, geradaEm: new Date().toISOString(),
        foco: tipo === "seg" ? SEGMENTOS[valor] : empreendimentos.find((e) => e.id === valor)?.nome,
      });
      if (leads.length) carregarGeradas();
    } catch (e) {
      setErros(e.fieldErrors ?? {});
      setErroGeral(e.message);
    } finally {
      setGerando(false);
    }
  }

  return (
    <div className="space-y-5">
      <header className="animate-fade-up print:hidden">
        <p className="pb-eyebrow">Campanhas</p>
        <h1 className="text-xl font-semibold">Base para campanha</h1>
        <p className="mt-1 max-w-2xl text-[13px] text-ink-2">
          Lista de leads com telefone para imprimir. Ficam de fora os vendidos e as saídas por &quot;já comprou&quot; e &quot;número errado&quot;. O lead continua com o corretor dele.
        </p>
      </header>

      <form onSubmit={gerar} noValidate className="space-y-3.5 rounded-2xl border border-line bg-card p-4 print:hidden sm:p-5">
        <div className="grid gap-3.5 md:grid-cols-2">
          <Campo rotulo="Nome da campanha" erro={erros.campanha}>
            <input value={f.campanha} onChange={set("campanha")} maxLength={80} placeholder="Ex.: Feirão de janeiro" className={classe("campanha")} />
          </Campo>
          <Campo rotulo="Empreendimento ou segmento" erro={erros.foco}>
            <select value={f.foco} onChange={set("foco")} className={classe("foco")}>
              <option value="">Escolha</option>
              <optgroup label="Segmento">
                {Object.entries(SEGMENTOS).map(([k, r]) => <option key={k} value={`seg:${k}`}>{r}</option>)}
              </optgroup>
              <optgroup label="Empreendimento">
                {empreendimentos.map((e) => <option key={e.id} value={`emp:${e.id}`}>{e.nome}</option>)}
              </optgroup>
            </select>
          </Campo>
          <Campo rotulo="Cadastrados de" erro={erros.de}><input type="date" value={f.de} max={hojeIso()} onChange={set("de")} className={classe("de")} /></Campo>
          <Campo rotulo="Até" erro={erros.ate}><input type="date" value={f.ate} max={hojeIso()} onChange={set("ate")} className={classe("ate")} /></Campo>
        </div>
        {erroGeral && <p role="alert" className="text-xs text-danger">{erroGeral}</p>}
        <button type="submit" disabled={gerando} className="h-12 w-full rounded-xl bg-gold-gradient px-6 text-sm font-semibold text-[#1a1408] transition hover:brightness-110 disabled:opacity-60 sm:w-auto">
          {gerando ? "Gerando..." : "Gerar base"}
        </button>
      </form>

      {base?.leads.length === 0 && <Vazio>Nenhum lead com esses filtros. Nada foi registrado.</Vazio>}

      {base?.leads.length > 0 && (
        <div className="rounded-2xl border border-line bg-card p-4 print:rounded-none print:border-0 print:p-0 print:shadow-none! sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">{base.campanha}</h2>
              <p className="text-[13px] text-ink-2">{base.foco} · cadastrados de {dia(base.de)} a {dia(base.ate)} · {quantos(base.leads.length)}</p>
            </div>
            <button type="button" onClick={() => window.print()} className="h-11 rounded-xl border border-gold/50 px-5 text-sm font-medium text-gold hover:bg-gold/10 print:hidden">Imprimir</button>
          </div>
          <div className="mt-4 overflow-x-auto print:overflow-visible">
            <table className="w-full min-w-[42rem] text-left text-[13px] print:min-w-0">
              <thead>
                <tr className="border-b border-line text-ink-3">
                  {["Nome", "Telefone", "Interesse", "Cadastro", "Corretor"].map((c) => <th key={c} scope="col" className="py-2 pr-3 font-medium">{c}</th>)}
                </tr>
              </thead>
              <tbody>
                {base.leads.map((l, i) => (
                  <tr key={i} className="border-b border-line-soft">
                    <td className="py-2 pr-3 font-medium">{l.nome}</td>
                    <td className="whitespace-nowrap py-2 pr-3 tabular-nums">{formatarTelefone(l.telefone)}</td>
                    <td className="py-2 pr-3">{l.empreendimento ?? "Ainda não decidiu"}</td>
                    <td className="whitespace-nowrap py-2 pr-3">{new Date(l.criadoEm).toLocaleDateString("pt-BR")}</td>
                    <td className="py-2">{l.corretor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs text-ink-3">Gerada em {diaHora(base.geradaEm)}. Uso interno da Place: não repasse e destrua o papel no fim da campanha.</p>
        </div>
      )}

      <div className="print:hidden">
        <h2 className="mb-3 text-[15px] font-semibold">Bases geradas</h2>
        {geradas.length === 0 ? <Vazio>Nenhuma base gerada ainda.</Vazio> : (
          <ul className="divide-y divide-line-soft rounded-2xl border border-line bg-card px-4">
            {geradas.map((b) => (
              <li key={b.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 text-[13px]">
                <div className="min-w-0">
                  <b className="font-semibold">{b.campanha}</b>
                  <p className="text-ink-2">{b.empreendimento ?? SEGMENTOS[b.segmento] ?? "Empreendimento excluído"} · {dia(b.de)} a {dia(b.ate)} · {quantos(b.total)}</p>
                </div>
                <span className="text-ink-3">{b.geradaPor ?? "Usuário excluído"}, {diaHora(b.geradaEm)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
