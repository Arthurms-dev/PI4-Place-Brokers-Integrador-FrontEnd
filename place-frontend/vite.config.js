import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";

// O WhatsApp só mostra a imagem da prévia com o endereço completo.
// Na Vercel, usa o domínio principal do projeto, que muda sozinho na próxima publicação.
function enderecoDoSite(env = process.env) {
  if (env.SITE_URL) return env.SITE_URL.replace(/\/+$/, "");
  return env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : "";
}

const previaDoLink = {
  name: "previa-do-link",
  transformIndexHtml: (html) => html.replaceAll("__SITE__", enderecoDoSite()),
};

export default defineConfig({
  plugins: [react(), tailwindcss(), previaDoLink],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.js",
    globals: true,
  },
});