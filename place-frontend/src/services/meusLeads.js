import { api } from "@/lib/apiClient";

export const listarMeusLeads = async () => (await api.get("/leads/meus")).leads;
/** Aceita o lead da roleta: devolve o lead com o contato liberado (409 se o prazo venceu e ele foi para outro). */
export const aceitarLead = async (id) => (await api.post(`/leads/${id}/aceitar`)).lead;
export const atualizarStatusLead = async (id, status) => (await api.patch(`/leads/${id}/status`, { status })).lead;
/** Pede ao gerente a saída do lead. Motivos em lib/saidaLead. */
export const pedirSaidaLead = async (id, motivo) => (await api.post(`/leads/${encodeURIComponent(id)}/pedir-saida`, { motivo })).lead;
export const listarClientes = async () => (await api.get("/clientes")).clientes;
export const criarCliente = async (dados) => (await api.post("/clientes", dados)).cliente;
/** Leva o lead para a carteira (cria ou reaproveita o cliente) para agendar visita e lançar venda. */
export const levarLeadParaCarteira = async (leadId) => (await api.post(`/leads/${leadId}/cliente`)).cliente;
