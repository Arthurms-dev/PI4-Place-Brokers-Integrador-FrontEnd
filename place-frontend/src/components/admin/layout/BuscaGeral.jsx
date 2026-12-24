import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { buscarNoPainel } from "@/lib/buscaGeral";
import { getLeads } from "@/services/admin/leads";
import { getLeadsDiretoria } from "@/services/diretor";
import { listarEmpreendimentos } from "@/services/empreendimentos";
import { getLeadsEquipe } from "@/services/gerente";
import { listarClientes, listarMeusLeads } from "@/services/meusLeads";

const q = encodeURIComponent;
// O que cada cargo pode achar, e a tela que abre no resultado. Cargo fora da lista busca só no menu.
const FONTES = {
  corretor: {
    leads: listarMeusLeads, clientes: listarClientes, imoveis: listarEmpreendimentos,
    abrir: { lead: (l) => `/corretor/leads?lead=${q(l.id)}`, cliente: (c) => `/corretor/leads?cliente=${q(c.id)}`, imovel: (e) => `/corretor/empreendimentos/${q(e.id)}` },
  },
  gerente: {
    leads: getLeadsEquipe, imoveis: listarEmpreendimentos,
    abrir: { lead: (l) => `/gerente/leads?lead=${q(l.id)}`, imovel: (e) => `/gerente/empreendimentos/${q(e.id)}` },
  },
  diretor: { leads: getLeadsDiretoria, abrir: { lead: (l) => `/diretor/leads?lead=${q(l.id)}` } },
  admin: {
    leads: getLeads, clientes: listarClientes, imoveis: listarEmpreendimentos,
    abrir: { lead: (l) => `/admin/leads?lead=${q(l.id)}`, cliente: (c) => `/admin/clientes?busca=${q(c.nome)}`, imovel: (e) => `/admin/imoveis?busca=${q(e.nome)}` },
  },
};
const ICONE = { lead: "users", cliente: "user", imovel: "building" };

/** Busca do topo: acha lead, cliente, imóvel e tela. Os dados só são pedidos quando o campo é usado. */
export function BuscaGeral({ cargo, items, aberta, onFechar }) {
  const fonte = FONTES[cargo];
  const navigate = useNavigate();
  const [busca, setBusca] = useState("");
  const [dados, setDados] = useState({});
  const [pendentes, setPendentes] = useState(0);
  const [marcado, setMarcado] = useState(0);
  const pedido = useRef(0);

  // A cada 1 minuto, no máximo: lead novo aparece sem pesar a tela.
  function carregar() {
    if (!fonte || Date.now() - pedido.current < 60000) return;
    pedido.current = Date.now();
    const partes = ["leads", "clientes", "imoveis"].filter((k) => fonte[k]);
    setPendentes(partes.length);
    partes.forEach((k) => fonte[k]()
      .then((lista) => setDados((d) => ({ ...d, [k]: lista })))
      .catch(() => { pedido.current = 0; })
      .finally(() => setPendentes((n) => n - 1)));
  }

  const grupos = useMemo(() => buscarNoPainel(busca, { telas: items, ...dados }), [busca, items, dados]);
  const lista = grupos.flatMap((g) => g.itens);
  const atual = lista[Math.min(marcado, lista.length - 1)];

  function ir(r) {
    navigate(r.tipo === "tela" ? r.item.href : fonte.abrir[r.tipo](r.item));
    setBusca("");
    document.activeElement?.blur();
    onFechar();
  }
  function aoTeclar(e) {
    if (e.key === "Escape") { setBusca(""); onFechar(); }
    if (e.key === "Enter" && atual) ir(atual);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setMarcado((i) => Math.max(0, Math.min(lista.length - 1, i + (e.key === "ArrowDown" ? 1 : -1))));
    }
  }
  const rotulo = !fonte ? "Buscar no menu" : fonte.clientes ? "Buscar cliente, lead ou imóvel" : fonte.imoveis ? "Buscar lead ou imóvel" : "Buscar lead";
  const digitou = busca.trim().length > 1;

  return (
    <div
      role="search"
      className={cn(
        "min-w-0 flex-1 sm:relative sm:ml-auto sm:block sm:max-w-[26rem] sm:border-0 sm:bg-transparent sm:p-0",
        aberta ? "absolute inset-x-0 top-full z-30 block border-b border-line-soft bg-page p-3" : "hidden",
      )}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setTimeout(() => setBusca(""), 150); }}
    >
      <label className="pb-search flex h-11 items-center gap-3 rounded-xl border border-line bg-card-2 px-3.5 text-ink-3 focus-within:border-gold/60">
        <Icon name="search" className="size-4 shrink-0" />
        <input
          type="search"
          role="combobox"
          value={busca}
          onFocus={carregar}
          onChange={(e) => { setBusca(e.target.value); setMarcado(0); }}
          onKeyDown={aoTeclar}
          placeholder={rotulo}
          autoFocus={aberta}
          aria-label={rotulo}
          aria-expanded={digitou}
          aria-controls="busca-geral"
          aria-activedescendant={digitou && atual ? `busca-${atual.id}` : undefined}
          className="w-full min-w-0 bg-transparent text-base text-ink outline-none placeholder:text-ink-3 sm:text-sm"
        />
      </label>
      {digitou && (
        <div id="busca-geral" role="listbox" aria-label="Resultados" className="animate-fade-in absolute inset-x-0 top-full z-40 mt-2 max-h-[70dvh] overflow-auto rounded-2xl border border-line bg-card p-2 shadow-2xl shadow-black/50 max-sm:inset-x-3">
          {grupos.map((g) => (
            <div key={g.titulo} role="group" aria-label={g.titulo}>
              <p className="px-3 pb-1 pt-2 text-xs font-semibold text-ink-3">{g.titulo}</p>
              {g.itens.map((r) => (
                <button key={r.id} id={`busca-${r.id}`} type="button" role="option" aria-selected={r === atual} onMouseEnter={() => setMarcado(lista.indexOf(r))} onClick={() => ir(r)}
                  className={cn("flex min-h-13 w-full items-center gap-3 rounded-xl px-3 py-1.5 text-left", r === atual && "bg-white/[0.06]")}>
                  {r.foto
                    ? <img src={r.foto} alt="" className="h-10 w-14 shrink-0 rounded-lg object-cover" />
                    : <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-gold/10 text-gold"><Icon name={r.item.icon ?? ICONE[r.tipo]} className="size-4.5" /></span>}
                  <span className="min-w-0">
                    <b className="block truncate text-sm font-semibold text-ink">{r.nome}</b>
                    {r.detalhe && <small className="block truncate text-xs text-ink-2">{r.detalhe}</small>}
                  </span>
                </button>
              ))}
            </div>
          ))}
          {!lista.length && <p className="px-3 py-4 text-sm text-ink-2">{pendentes > 0 ? "Procurando…" : `Nada encontrado para "${busca.trim()}".`}</p>}
        </div>
      )}
    </div>
  );
}
