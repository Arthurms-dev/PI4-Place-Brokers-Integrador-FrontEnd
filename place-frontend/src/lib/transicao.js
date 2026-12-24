// Foto que cresce até virar a página do imóvel (e volta para o lugar ao fechar).
// Nos painéis, o que foi decidido anda até o lugar novo ("pb-item").
// Usa a View Transitions API do navegador; sem ela, ou com "menos movimento", só troca a tela.

const podeAnimar = () =>
  typeof document.startViewTransition === "function" && !window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

/** O React desenha a tela nova um instante depois do clique: espera ela existir (ou desiste em 400 ms). */
function esperar(condicao) {
  return new Promise((resolver) => {
    const inicio = Date.now();
    const olhar = () => (condicao() || Date.now() - inicio > 400 ? resolver() : setTimeout(olhar, 10));
    olhar();
  });
}

/**
 * @param {() => void} atualizar muda a tela
 * @param {{ de?: Element|null, pronto: () => boolean, para?: () => Element|null, nome?: string, classe?: string|null }} opcoes
 *   `de` é o elemento que se move; `para`, onde ele termina (nada = ele só sai).
 *   `classe` fica no <html> durante o movimento, para o CSS cuidar do resto da tela.
 * @returns {Promise<void>|undefined} termina quando a tela nova já está desenhada
 */
export function comTransicao(atualizar, { de = null, pronto, para = () => null, nome = "pb-foco", classe = null }) {
  if (!podeAnimar()) {
    atualizar();
    return undefined;
  }
  if (de) de.style.viewTransitionName = nome;
  if (classe) document.documentElement.classList.add(classe);
  let destino = null;
  const transicao = document.startViewTransition(async () => {
    atualizar();
    await esperar(pronto);
    if (de) de.style.viewTransitionName = "";
    destino = para();
    if (destino) destino.style.viewTransitionName = nome;
  });
  // Clique rápido em outra coisa cancela o movimento; a tela já mudou, então não é erro.
  transicao.ready.catch(() => {});
  transicao.finished.finally(() => {
    if (classe) document.documentElement.classList.remove(classe);
    if (destino) destino.style.viewTransitionName = "";
  });
  return transicao.updateCallbackDone;
}

let origem = null;
const detalhe = () => document.querySelector("[data-foto-detalhe]");

/** Clique normal num link com foto: abre o imóvel com a foto crescendo. Ctrl/Cmd e botão do meio seguem o link.
 * `foto`: a imagem que cresce, quando ela não está dentro do link nem do card. */
export function abrirImovel(evento, navigate, foto = null) {
  if (evento.defaultPrevented || evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return;
  evento.preventDefault();
  const link = evento.currentTarget;
  origem = foto ?? link.querySelector("img") ?? link.closest("[data-imovel]")?.querySelector("img") ?? null;
  const destino = link.getAttribute("href");
  const anima = podeAnimar();
  comTransicao(() => navigate(destino, { state: { comFoto: anima } }), { de: origem, pronto: detalhe, para: detalhe, classe: "pb-abrindo" });
}

export function fecharImovel(voltar) {
  const alvo = origem?.isConnected ? origem : null;
  origem = null;
  // Galeria já fora da tela: a foto não atravessa a página, só troca.
  const foto = detalhe();
  const aVista = Boolean(foto && foto.getBoundingClientRect().bottom > 80);
  comTransicao(voltar, { de: aVista ? foto : null, pronto: () => !detalhe(), para: () => (aVista ? alvo : null), classe: "pb-abrindo" });
}
