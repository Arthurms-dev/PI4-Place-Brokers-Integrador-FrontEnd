import { api } from "@/lib/apiClient";

/** Bases já geradas (gerente: as dele; diretor: as da diretoria), sem os dados dos clientes. */
export const listarBases = async () => (await api.get("/bases")).bases;
/** Gera e registra a base. Devolve { id, leads }; sem lead no filtro, nada é registrado. */
export const gerarBase = (dados) => api.post("/bases", dados);
