/* Place Brokers: se este index.html for de uma versão que já saiu do ar (deploy acabou de trocar),
   o arquivo principal do site dá 404 e a tela fica em branco. Aqui, antes de tudo, recarrega uma vez
   para pegar a versão nova. Fica fora do bundle porque o problema é justamente o bundle não carregar.
   Usa a mesma chave do aviso de versão do main.jsx, para os dois não entrarem em loop. */
window.addEventListener("error", function (evento) {
  var alvo = evento.target;
  var endereco = alvo && (alvo.src || alvo.href);
  if (!endereco || String(endereco).indexOf("/assets/") === -1) return;
  var CHAVE = "placebrokers_recarregou_versao";
  var ultima = 0;
  try { ultima = Number(sessionStorage.getItem(CHAVE)) || 0; } catch (e) { /* sem sessionStorage */ }
  if (Date.now() - ultima < 30000) return;
  try { sessionStorage.setItem(CHAVE, String(Date.now())); } catch (e) { /* segue mesmo assim */ }
  location.reload();
}, true);
