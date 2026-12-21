import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { capturarUtms } from "./lib/utm";
import { iniciarMonitoramento } from "./lib/monitoramento";
import "./index.css";

// O Sentry chega depois da primeira tela, para não pesar na abertura do site.
window.addEventListener("load", () => {
  (window.requestIdleCallback ?? ((f) => setTimeout(f, 1500)))(() => iniciarMonitoramento());
});

// Guarda os utm_* da URL de entrada (anúncios, links de campanha) para irem junto com o lead.
capturarUtms(window.location.search);

// Depois de um deploy, quem estava com o site aberto ainda tem a versão antiga e os arquivos
// dela não existem mais: em vez de tela branca, recarrega uma vez para pegar a versão nova.
window.addEventListener("vite:preloadError", (evento) => {
  const CHAVE = "placebrokers_recarregou_versao";
  let ultima = 0;
  try { ultima = Number(sessionStorage.getItem(CHAVE)) || 0; } catch { /* sem sessionStorage */ }
  if (Date.now() - ultima < 30_000) return; // já tentou agora: não entra em loop
  try { sessionStorage.setItem(CHAVE, String(Date.now())); } catch { /* segue mesmo assim */ }
  evento.preventDefault();
  window.location.reload();
});

// Service worker das notificações de lead (só funciona em https e no site publicado).
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
