// Abrir o WhatsApp ou o telefone não prova que o corretor falou com o cliente. Guardamos o último toque até ele
// dizer como foi: só a conversa recomeça as 72 horas do lead. O nome do cliente fica só na memória da tela.
const CHAVE = "pb-contato";
export const ABRIU_CONTATO = "pb:contato";
export const CONTATO_RESPONDIDO = "pb:contato-respondido";

let nomes = {};

export function anotarContato(lead, tipo) {
  nomes = { [lead.id]: lead.nome };
  try {
    sessionStorage.setItem(CHAVE, JSON.stringify({ id: lead.id, tipo }));
  } catch {
    /* sem armazenamento: a pergunta só não aparece depois de recarregar */
  }
  window.dispatchEvent(new CustomEvent(ABRIU_CONTATO, { detail: { id: lead.id, tipo, nome: lead.nome } }));
}

export function contatoPendente() {
  try {
    const salvo = JSON.parse(sessionStorage.getItem(CHAVE));
    return salvo?.id ? { ...salvo, nome: nomes[salvo.id] ?? null } : null;
  } catch {
    return null;
  }
}

export function limparContato() {
  try {
    sessionStorage.removeItem(CHAVE);
  } catch {
    /* idem */
  }
}

/** Avisa as telas abertas que o lead mudou (prazo, tentativas ou pedido de saída). */
export const avisarResposta = (id) => window.dispatchEvent(new CustomEvent(CONTATO_RESPONDIDO, { detail: { id } }));
