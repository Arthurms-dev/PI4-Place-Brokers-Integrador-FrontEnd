import { api } from "@/lib/apiClient";

export const getEquipe = () => api.get("/gerente/equipe");
export const getLeadsEquipe = async () => (await api.get("/gerente/leads")).leads;
export const getAgendaEquipe = async () => (await api.get("/gerente/agendamentos")).agendamentos;
export const reatribuirLead = async (id, corretorId) =>
  (await api.patch(`/gerente/leads/${id}/corretor`, { corretorId })).lead;
/** Saída do lead (só o gerente marca). Motivos em lib/saidaLead. */
export const marcarSaidaLead = async (id, motivo) =>
  (await api.patch(`/gerente/leads/${encodeURIComponent(id)}/saida`, { motivo })).lead;
/** Histórico do lead, só leitura (lead com corretor da equipe). */
export const getAtividadesLead = async (id) =>
  (await api.get(`/gerente/leads/${encodeURIComponent(id)}/atividades`)).atividades;
/** Leads parados e desempenho de atendimento nos últimos 30 dias. */
export const getDesempenho = () => api.get("/gerente/desempenho");
