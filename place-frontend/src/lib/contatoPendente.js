// Abrir o WhatsApp ou o telefone não prova que o corretor falou com o cliente. Guardamos o último toque até ele
// dizer como foi: só a conversa recomeça as 72 horas do lead. O nome do cliente fica só na memória da tela.
const CHAVE = "pb-contato";
export const ABRIU_CONTATO = "pb:contato";
export const CONTATO_RESPONDIDO = "pb:contato-respondido";

let nomes = {};

export function anotarContato(lead, tipo, extra = {}) {
  nomes = { [lead.id]: lead.nome };
  const contato = { id: lead.id, tipo, precisaAvancar: Boolean(lead.precisaAvancar), etapas: lead.etapas ?? [], ...extra };
  try {
    sessionStorage.setItem(CHAVE, JSON.stringify(contato));
  } catch {
    /* sem armazenamento: a pergunta só não aparece depois de recarregar */
  }
  window.dispatchEvent(new CustomEvent(ABRIU_CONTATO, { detail: { ...contato, nome: lead.nome } }));
}

/** O corretor já falou com o cliente e quer contar: pergunta na hora o que ficou combinado. `etapa` deixa a resposta em destaque. */
export const contarConversa = (lead, etapa) => anotarContato(lead, "observacao", { direto: true, etapa });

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

/** Avisa as telas abertas que o lead mudou (prazo, tentativas ou lead encerrado). */
export const avisarResposta = (id, conversou = false) => window.dispatchEvent(new CustomEvent(CONTATO_RESPONDIDO, { detail: { id, conversou } }));
