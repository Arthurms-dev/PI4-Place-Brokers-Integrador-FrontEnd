import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { LeadDetailsDrawer } from "@/components/admin/leads/LeadDetailsDrawer";
import { LeadsKanban } from "@/components/admin/leads/LeadsKanban";
import { LeadsTable } from "@/components/admin/leads/LeadsTable";
import { LeadsToolbar } from "@/components/admin/leads/LeadsToolbar";
import { ViewToggle } from "@/components/admin/leads/ViewToggle";
import { Abas } from "@/components/ui/Abas";
import { useAsyncData } from "@/hooks/useAsyncData";
import { usePageTitle } from "@/hooks/usePageTitle";
import { DEFAULT_FILTERS, filterLeads } from "@/lib/leadFilters";
import { LEAD_STATUSES } from "@/lib/leads";
import { getLeads, getCorretores, updateLeadStatus, assignLead, convertLeadToCliente } from "@/services/admin/leads";

const loadLeadsPage = () => Promise.all([getLeads(), getCorretores()]);

export default function LeadsPage() {
  usePageTitle("Leads");

  const { data, loading, error } = useAsyncData(loadLeadsPage);
  const [leads, setLeads] = useState([]);
  const [view, setView] = useState("table");
  const [params] = useSearchParams();
  // O Início manda para cá com ?corretor=sem (só os que ninguém atende).
  const [filters, setFilters] = useState({ ...DEFAULT_FILTERS, corretor: params.get("corretor") === "sem" ? "sem" : "todos" });
  const [selectedId, setSelectedId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [assignNotice, setAssignNotice] = useState(null);

  useEffect(() => {
    if (data) setLeads(data[0]);
  }, [data]);

  const corretores = data?.[1] ?? [];

  const empreendimentos = useMemo(() => {
    const byId = new Map();
    leads.forEach((l) => l.empreendimento && byId.set(l.empreendimento.id, l.empreendimento));
    return [...byId.values()].sort((a, b) => a.nome.localeCompare(b.nome));
  }, [leads]);

  const filtered = useMemo(() => filterLeads(leads, filters), [leads, filters]);
  // As abas contam com os outros filtros aplicados.
  const abas = useMemo(() => {
    const base = filterLeads(leads, { ...filters, status: "todos" });
    return [["todos", "Todos", base.length], ...LEAD_STATUSES.map((s) => [s.value, s.label, base.filter((l) => l.status === s.value).length])];
  }, [leads, filters]);
  const selected = leads.find((l) => l.id === selectedId) ?? null;

  async function mutate(id, patch, request) {
    const previous = leads;
    setActionError("");
    setLeads((current) => current.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    try {
      await request();
      return true;
    } catch (err) {
      setLeads(previous);
      // 409: a regra de negócio barrou (ex.: venda pendente antes do repasse); a API diz o que fazer.
      setActionError(err?.status === 409 && err.message ? err.message : "Não foi possível salvar a alteração. Tente novamente.");
      return false;
    }
  }

  const handleStatusChange = (id, status) => mutate(id, { status }, () => updateLeadStatus(id, status));
  // O seletor salva sozinho: o retorno só aparece depois que a API confirmou a atribuição.
  const handleAssign = async (id, corretorId) => {
    const corretor = corretores.find((c) => c.id === corretorId) ?? null;
    setAssignNotice(null);
    const saved = await mutate(id, { corretor }, () => assignLead(id, corretorId));
    if (saved) setAssignNotice({ id, text: corretor ? `Lead enviado para ${corretor.nome}.` : "Lead ficou sem corretor." });
  };
  const handleConvert = (id) => mutate(id, { status: "convertido" }, () => convertLeadToCliente(id));

  if (loading) return <p className="py-10 text-center text-sm text-ink-2">Carregando leads…</p>;
  if (error) {
    return (
      <p role="alert" className="py-10 text-center text-sm text-danger">
        Não foi possível carregar os leads. Tente novamente em instantes.
      </p>
    );
  }

  const emptyMessage =
    leads.length === 0
      ? "Nenhum lead recebido ainda. Os contatos enviados pelo formulário do site aparecerão aqui."
      : "Nenhum lead encontrado com esses filtros.";

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1>Leads</h1>
          <p className="mt-1 max-w-2xl text-[15px] text-ink-2">Todos os contatos, do mais recente para o mais antigo.</p>
        </div>
        <ViewToggle value={view} onChange={setView} />
      </div>

      <LeadsToolbar filters={filters} onChange={setFilters} empreendimentos={empreendimentos} corretores={corretores} />

      {view === "table" && <Abas rotulo="Status" itens={abas} ativo={filters.status} onEscolher={(status) => setFilters((f) => ({ ...f, status }))} />}

      {actionError && (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-[15px] text-danger">
          {actionError}
        </p>
      )}

      {view === "table" ? (
        <LeadsTable key={JSON.stringify(filters)} leads={filtered} selectedId={selectedId} onSelect={setSelectedId} emptyMessage={emptyMessage} />
      ) : (
        <LeadsKanban leads={filterLeads(leads, { ...filters, status: "todos" })} onSelect={setSelectedId} onStatusChange={handleStatusChange} />
      )}

      {selected && (
        <LeadDetailsDrawer
          lead={selected}
          corretores={corretores}
          assignNotice={assignNotice?.id === selected.id ? assignNotice.text : ""}
          onClose={() => {
            setSelectedId(null);
            setAssignNotice(null);
          }}
          onStatusChange={handleStatusChange}
          onAssign={handleAssign}
          onConvert={handleConvert}
        />
      )}
    </div>
  );
}
