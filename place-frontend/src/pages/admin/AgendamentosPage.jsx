import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  atualizarStatusAgendamento,
  criarAgendamento,
  getAgendamentos,
  getClientes,
  getEmpreendimentos,
  remarcarAgendamento,
} from "@/services/admin/agendamentos";
import { getCorretores } from "@/services/admin/leads";
import { usePageTitle } from "@/hooks/usePageTitle";
import AgendamentosPorDia from "@/components/admin/agendamentos/AgendamentosPorDia";
import { Abas } from "@/components/ui/Abas";
import { digitosTelefone } from "@/lib/atendimento";
import AgendamentosToolbar from "@/components/admin/agendamentos/AgendamentosToolbar";
import AgendamentosTable from "@/components/admin/agendamentos/AgendamentosTable";
import AgendamentosCalendar from "@/components/admin/agendamentos/AgendamentosCalendar";
import AgendamentoFormDrawer from "@/components/admin/agendamentos/AgendamentoFormDrawer";
import AgendamentoDetailsDrawer from "@/components/admin/agendamentos/AgendamentoDetailsDrawer";

export default function AgendamentosPage() {
  usePageTitle("Agendamentos");
  const [agendamentos, setAgendamentos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [corretores, setCorretores] = useState([]);
  const [empreendimentos, setEmpreendimentos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const [viewMode, setViewMode] = useState("proximos");
  const [semanaBase, setSemanaBase] = useState(new Date());
  const [filtros, setFiltros] = useState({ status: "", tipo: "", corretorId: "" });
  const [agendamentoSelecionado, setAgendamentoSelecionado] = useState(null);
  // "Agendar visita", na ficha do lead, abre o formulário já com o corretor e o imóvel dele.
  const lead = useLocation().state?.lead;
  const [formAberto, setFormAberto] = useState(Boolean(lead));

  useEffect(() => {
    carregarTudo();
  }, []);

  async function carregarTudo() {
    setCarregando(true);
    setErro("");
    try {
      const [resAgendamentos, resCorretores, resClientes, resEmpreendimentos] = await Promise.allSettled([
        getAgendamentos(),
        getCorretores(),
        getClientes(),
        getEmpreendimentos(),
      ]);
      setAgendamentos(resAgendamentos.status === "fulfilled" ? resAgendamentos.value : []);
      setCorretores(resCorretores.status === "fulfilled" ? resCorretores.value : []);
      setClientes(resClientes.status === "fulfilled" ? resClientes.value : []);
      setEmpreendimentos(resEmpreendimentos.status === "fulfilled" ? resEmpreendimentos.value : []);
      if (resAgendamentos.status === "rejected") {
        setErro(resAgendamentos.reason?.message ?? "Não foi possível carregar os agendamentos.");
      }
    } finally {
      setCarregando(false);
    }
  }

  const agendamentosFiltrados = agendamentos.filter((a) => {
    if (filtros.status && a.status !== filtros.status) return false;
    if (filtros.tipo && a.tipo !== filtros.tipo) return false;
    if (filtros.corretorId && a.corretor?.id !== filtros.corretorId) return false;
    return true;
  });

  async function handleCriar(dados) {
    const novo = await criarAgendamento(dados);
    setAgendamentos((lista) => [...lista, novo]);
    setFormAberto(false);
  }

  async function handleAtualizarStatus(id, status, extra) {
    const atualizado = await atualizarStatusAgendamento(id, status, extra);
    setAgendamentos((lista) => lista.map((a) => (a.id === id ? atualizado : a)));
    setAgendamentoSelecionado(atualizado);
  }

  async function handleRemarcar(id, dataHora) {
    const atualizado = await remarcarAgendamento(id, dataHora);
    setAgendamentos((lista) => lista.map((a) => (a.id === id ? atualizado : a)));
    setAgendamentoSelecionado(atualizado);
  }

  function mudarSemana(dias) {
    setSemanaBase((data) => {
      const nova = new Date(data);
      nova.setDate(nova.getDate() + dias);
      return nova;
    });
  }

  const clienteDoLead = lead?.telefone && clientes.find((c) => c.telefone && digitosTelefone(c.telefone) === digitosTelefone(lead.telefone));
  const aguardando = agendamentos.filter((a) => a.status === "agendado" && new Date(a.dataHora) >= new Date()).length;

  if (carregando) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Carregando agendamentos">
        <div className="h-11 w-56 animate-pulse rounded-xl bg-card" />
        <div className="h-72 animate-pulse rounded-2xl bg-card" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1>Agendamentos</h1>
          <p className="mt-1 text-[15px] text-ink-2">
            {aguardando > 0 ? <button type="button" onClick={() => { setFiltros((f) => ({ ...f, status: "agendado" })); setViewMode("proximos"); }} className="min-h-11 text-gold underline underline-offset-4">{aguardando === 1 ? "1 compromisso falta confirmar" : `${aguardando} compromissos faltam confirmar`}</button> : "Visitas a imóveis e reuniões com clientes."}
          </p>
        </div>
        <button type="button" onClick={() => setFormAberto(true)} className="h-11 rounded-xl bg-gold-gradient px-5 text-[15px] font-semibold text-[#1a1408] transition hover:brightness-105">Novo agendamento</button>
      </div>

      {erro && <p role="alert" className="rounded-2xl bg-danger/15 px-5 py-4 text-[15px]">{erro}</p>}

      <Abas rotulo="Visualização" itens={[["proximos", "Próximos"], ["calendario", "Semana"], ["tabela", "Todos", agendamentos.length]]} ativo={viewMode} onEscolher={setViewMode} />
      <AgendamentosToolbar filtros={filtros} onFiltrosChange={setFiltros} corretores={corretores} />

      {viewMode === "calendario" ? (
        <AgendamentosCalendar
          agendamentos={agendamentosFiltrados}
          semanaBase={semanaBase}
          onMudarSemana={mudarSemana}
          onSelecionar={setAgendamentoSelecionado}
        />
      ) : viewMode === "proximos" ? (
        <AgendamentosPorDia agendamentos={agendamentosFiltrados} onSelecionar={setAgendamentoSelecionado} />
      ) : (
        <AgendamentosTable agendamentos={[...agendamentosFiltrados].sort((a, b) => new Date(b.dataHora) - new Date(a.dataHora))} onSelecionar={setAgendamentoSelecionado} />
      )}

      <AgendamentoFormDrawer
        aberto={formAberto}
        onFechar={() => setFormAberto(false)}
        onSalvar={handleCriar}
        clientes={clientes}
        corretores={corretores}
        empreendimentos={empreendimentos}
        inicial={lead && { corretorId: lead.corretorId ?? "", empreendimentoId: lead.empreendimentoId ?? "", clienteId: clienteDoLead?.id ?? "" }}
        aviso={lead && !clienteDoLead ? `${lead.nome} ainda não está na lista de clientes. Volte ao lead e toque em "Converter em cliente" antes de agendar.` : ""}
      />

      <AgendamentoDetailsDrawer
        key={agendamentoSelecionado?.id ?? "nenhum"}
        agendamento={agendamentoSelecionado}
        onFechar={() => setAgendamentoSelecionado(null)}
        onAtualizarStatus={handleAtualizarStatus}
        onRemarcar={handleRemarcar}
      />
    </div>
  );
}