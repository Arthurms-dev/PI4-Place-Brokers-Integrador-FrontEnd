import { api } from "@/lib/apiClient";

/** Clientes cadastrados pelo próprio corretor, à espera do gerente (gerente: só a equipe dele; admin: todos). */
export const listarClientesParaAprovar = async () => (await api.get("/aprovacoes/clientes")).clientes;
/** Recusado: o cadastro é apagado. */
export const decidirCliente = (id, aprovado) => api.patch(`/aprovacoes/clientes/${encodeURIComponent(id)}`, { aprovado });
