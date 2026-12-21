import { api } from "@/lib/apiClient";

/** Leads parados há 72 horas, sem nome nem contato: { leads, limites: { dia, corretor }, pegosHoje }. */
export const carregarPainelLeads = () => api.get("/leads/painel");
/** Pega o lead: devolve com o contato (409 se outro pegou antes, se o lead era dele ou no limite do dia). */
export const pegarLead = async (id) => (await api.post(`/leads/${encodeURIComponent(id)}/pegar`)).lead;
export const salvarLimitesPainel = async (limites) => (await api.put("/leads/painel/limites", limites)).limites;
