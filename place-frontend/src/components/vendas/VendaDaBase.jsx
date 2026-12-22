import { useEffect, useState } from "react";
import { CAMPO, Campo, Folha } from "@/components/admin/equipe/ui";
import { getEquipe } from "@/services/gerente";
import { listarEmpreendimentos } from "@/services/empreendimentos";
import { registrarVendaDaBase } from "@/services/vendas";

/** Hoje em Recife, no formato do campo de data (AAAA-MM-DD). */
const hojeIso = () => new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
const soDigitos = (s) => s.replace(/\D/g, "");
const moeda = (digitos) => (digitos ? (Number(digitos) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "");

/** Só o gerente: venda de um cliente da base. Entra confirmada, por isso passa por uma conferência antes. */
export function VendaDaBase({ onClose, onRegistrada }) {
  const [empreendimentos, setEmpreendimentos] = useState([]);
  const [corretores, setCorretores] = useState([]);
  const [f, setF] = useState({ nome: "", telefone: "", empreendimentoId: "", centavos: "", corretorId: "", unidade: "", dataVenda: hojeIso() });
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState("");
  const [conferindo, setConferindo] = useState(false);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    listarEmpreendimentos().then(setEmpreendimentos).catch(() => {});
    getEquipe().then((e) => setCorretores(e.membros.filter((m) => m.ativo))).catch(() => {});
  }, []);

  const set = (campo) => (e) => setF((s) => ({ ...s, [campo]: e.target.value }));
  const classe = (c) => `${CAMPO} ${erros[c] ? "border-danger" : "border-line focus:border-gold"}`;
  const nomeDe = (lista, id) => lista.find((x) => x.id === id)?.nome ?? "";

  function conferir(ev) {
    ev.preventDefault();
    const e = {};
    if (!f.nome.trim()) e.nome = "Informe o nome completo.";
    if (soDigitos(f.telefone).length < 10) e.telefone = "Informe o telefone com DDD.";
    if (!f.empreendimentoId) e.empreendimentoId = "Escolha o empreendimento.";
    if (!Number(f.centavos)) e.valor = "Informe o valor da venda.";
    if (!f.corretorId) e.corretorId = "Escolha quem vendeu.";
    if (!f.dataVenda) e.dataVenda = "Informe a data da venda.";
    else if (f.dataVenda > hojeIso()) e.dataVenda = "A data da venda não pode ser futura.";
    setErros(e);
    setErroGeral("");
    setConferindo(!Object.keys(e).length);
  }

  async function registrar() {
    setEnviando(true);
    try {
      onRegistrada(await registrarVendaDaBase({
        nome: f.nome.trim(), telefone: f.telefone, empreendimentoId: f.empreendimentoId, valor: Number(f.centavos) / 100,
        corretorId: f.corretorId, unidade: f.unidade.trim() || null, dataVenda: f.dataVenda,
      }));
    } catch (err) {
      setErros(err.fieldErrors ?? {});
      setErroGeral(err.message);
      setConferindo(false);
      setEnviando(false);
    }
  }

  if (conferindo) {
    const linhas = [
      ["Cliente", f.nome.trim()], ["Telefone", f.telefone], ["Empreendimento", nomeDe(empreendimentos, f.empreendimentoId)],
      ["VGV", moeda(f.centavos)], ["Vendido por", nomeDe(corretores, f.corretorId)], ["Unidade", f.unidade.trim()],
      ["Data", f.dataVenda.split("-").reverse().join("/")],
    ];
    return (
      <Folha titulo="Confira a venda" onClose={onClose}>
        <dl className="divide-y divide-line-soft rounded-xl border border-line-soft bg-card-2 px-4">
          {linhas.filter(([, v]) => v).map(([r, v]) => (
            <div key={r} className="flex justify-between gap-4 py-2.5 text-sm"><dt className="text-ink-3">{r}</dt><dd className="min-w-0 break-words text-right font-medium">{v}</dd></div>
          ))}
        </dl>
        <p className="mt-3 text-[13px] text-ink-2">A venda entra confirmada e já soma no VGV. Depois de registrada, ela não pode ser alterada.</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setConferindo(false)} className="h-12 rounded-xl border border-line text-sm text-ink-2">Corrigir</button>
          <button type="button" disabled={enviando} onClick={registrar} className="h-12 rounded-xl bg-gold-gradient text-sm font-semibold text-[#1a1408] transition hover:brightness-110 disabled:opacity-60">
            {enviando ? "Registrando..." : "Registrar venda"}
          </button>
        </div>
      </Folha>
    );
  }

  return (
    <Folha titulo="Venda de cliente da base" onClose={onClose}>
      <form onSubmit={conferir} noValidate className="space-y-3.5">
        <p className="text-[13px] text-ink-2">O sistema acha o cliente pelo telefone, mesmo que esteja com um corretor de outra equipe, e passa para quem vendeu.</p>
        <Campo rotulo="Nome completo do cliente" erro={erros.nome}><input value={f.nome} onChange={set("nome")} className={classe("nome")} /></Campo>
        <Campo rotulo="Telefone (com DDD)" erro={erros.telefone}><input type="tel" value={f.telefone} onChange={set("telefone")} placeholder="(81) 99999-9999" className={classe("telefone")} /></Campo>
        <Campo rotulo="Empreendimento" erro={erros.empreendimentoId}>
          <select value={f.empreendimentoId} onChange={set("empreendimentoId")} className={classe("empreendimentoId")}>
            <option value="">Escolha o empreendimento</option>
            {empreendimentos.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
          </select>
        </Campo>
        <Campo rotulo="Valor da venda (VGV)" erro={erros.valor}>
          <input inputMode="numeric" placeholder="R$ 0,00" value={moeda(f.centavos)} onChange={(e) => setF((s) => ({ ...s, centavos: soDigitos(e.target.value).slice(0, 12) }))} className={classe("valor")} />
        </Campo>
        <Campo rotulo="Corretor que vendeu" erro={erros.corretorId}>
          <select value={f.corretorId} onChange={set("corretorId")} className={classe("corretorId")}>
            <option value="">Escolha o corretor da sua equipe</option>
            {corretores.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </Campo>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Campo rotulo="Unidade (opcional)" erro={erros.unidade}><input value={f.unidade} maxLength={40} placeholder="Ex.: Torre A, 1203" onChange={set("unidade")} className={classe("unidade")} /></Campo>
          <Campo rotulo="Data da venda" erro={erros.dataVenda}><input type="date" value={f.dataVenda} max={hojeIso()} onChange={set("dataVenda")} className={classe("dataVenda")} /></Campo>
        </div>
        {erroGeral && <p role="alert" className="text-xs text-danger">{erroGeral}</p>}
        <button type="submit" className="h-12 w-full rounded-xl bg-gold-gradient text-sm font-semibold text-[#1a1408] transition hover:brightness-110">Conferir</button>
      </form>
    </Folha>
  );
}
