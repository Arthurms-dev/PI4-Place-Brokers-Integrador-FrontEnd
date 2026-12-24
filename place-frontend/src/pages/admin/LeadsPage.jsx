import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { LeadDetailsDrawer } from "@/components/admin/leads/LeadDetailsDrawer";
import { LeadsKanban } from "@/components/admin/leads/LeadsKanban";
import { LeadsSummary } from "@/components/admin/leads/LeadsSummary";
import { LeadsTable } from "@/components/admin/leads/LeadsTable";
import { LeadsToolbar } from "@/components/admin/leads/LeadsToolbar";
import { ViewToggle } from "@/components/admin/leads/ViewToggle";
import { Card } from "@/components/ui/Card";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useFichaNoEndereco } from "@/hooks/useFichaNoEndereco";
import { usePageTitle } from "@/hooks/usePageTitle";
import { DEFAULT_FILTERS, filterLeads } from "@/lib/leadFilters";
import { getLeads, getCorretores, updateLeadStatus, assignLead, convertLeadToCliente } from "@/services/admin/leads";

const loadLeadsPage = () => Promise.all([getLeads(), getCorretores()]);

export default function LeadsPage() {
  usePageTitle("Leads");

  const { data, loading, error } = useAsyncData(loadLeadsPage);
  const [leads, setLeads] = useState([]);
  const [view, setView] = useState("table");
  // "Leads sem corretor", no Início, já abre filtrado.
  const corretorInicial = useLocation().state?.corretor;
  const [filters, setFilters] = useState({ ...DEFAULT_FILTERS, ...(corretorInicial && { corretor: corretorInicial }) });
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
  // O lead aberto fica no endereço: a busca do topo abre direto a ficha.
  const ficha = useFichaNoEndereco(leads);
  const selected = ficha.aberto;
  const setSelectedId = (id) => ficha.abrir({ id });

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
    <>
      <section className="pb-page-header flex flex-wrap items-center justify-between gap-4 pb-0!">
        <div>
          <h1 className="pb-page-title">Leads</h1>
        </div>
        <ViewToggle value={view} onChange={setView} />
      </section>

      <LeadsSummary leads={leads} status={filters.status} onStatus={(status) => setFilters((f) => ({ ...f, status }))} />

      <LeadsToolbar
        filters={filters}
        onChange={setFilters}
        empreendimentos={empreendimentos}
        corretores={corretores}
        total={filtered.length}
      />

      {actionError && (
        <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-2 text-xs text-danger">
          {actionError}
        </p>
      )}

      {view === "table" ? (
        <Card className="overflow-hidden p-0">
          <LeadsTable leads={filtered} selectedId={selected?.id} onSelect={setSelectedId} emptyMessage={emptyMessage} />
        </Card>
      ) : (
        <LeadsKanban leads={filtered} onSelect={setSelectedId} onStatusChange={handleStatusChange} />
      )}

      {selected && (
        <LeadDetailsDrawer
          lead={selected}
          corretores={corretores}
          assignNotice={assignNotice?.id === selected.id ? assignNotice.text : ""}
          onClose={() => {
            ficha.fechar();
            setAssignNotice(null);
          }}
          onStatusChange={handleStatusChange}
          onAssign={handleAssign}
          onConvert={handleConvert}
        />
      )}
    </>
  );
}
