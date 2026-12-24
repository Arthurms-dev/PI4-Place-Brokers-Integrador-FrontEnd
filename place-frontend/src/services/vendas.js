import { api } from "@/lib/apiClient";

export const listarVendas = () => api.get("/vendas");
export const criarVenda = (dados) => api.post("/vendas", dados);
/** Venda de cliente da base (só o gerente): já entra confirmada. */
export const registrarVendaDaBase = (dados) => api.post("/vendas/base", dados);
/** Clientes que estavam com o corretor e foram vendidos por outro. */
export const listarVendasPerdidas = async () => (await api.get("/vendas/perdidas")).vendas;
/** O valor que estava na tela vai junto: se o corretor mudou a venda nesse meio-tempo, a API pede para conferir. */
export const decidirVenda = (id, status, valor) => api.patch(`/vendas/${id}`, { status, valor });
