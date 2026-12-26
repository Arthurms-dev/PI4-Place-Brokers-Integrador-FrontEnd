# Place Brokers: site e painéis

Vite, React 19 e Tailwind 4, código em `place-frontend/`. Stack, variáveis e rotas estão no `README.md`.

## Antes de mexer

- Confira `git log -5` e o código atual: há mais de uma pessoa mexendo.
- Se o pedido tiver mais de uma interpretação, pergunte antes de implementar.

## Código

- O mínimo que resolve, no estilo do arquivo. Não refatore o que não faz parte do pedido.
- O site não fala com o Supabase: tudo passa pela API, com `api` de `src/lib/apiClient.js`, em `src/services/`.
- Tela nova entra em `src/App.jsx` com `lazy()`. Os menus dos cargos ficam em `src/lib/areas.js`; o do admin, em `src/pages/admin/AdminLayout.jsx`.
- Biblioteca pesada (PDF, mapa, monitor de erros) só carrega quando for usada.
- Foto em card: miniatura (`capa_miniatura_url`), `loading="lazy"` e `decoding="async"`.
- Script ou iframe de fora é barrado pela Content-Security-Policy do `vercel.json`.
- `npm test` e `npm run build` precisam passar antes do commit.

## Visual

- Melhore a partir do que já existe; não redesenhe do zero.
- Útil e bonito, com efeitos que ajudam, sem cara de modelo pronto.
- Confira no celular e no computador.

## Nunca no repositório

Chaves, `.env`, dados reais de clientes ou corretores, valores e condições comerciais.

## Git

- Quem commita é a pessoa: entregue os comandos prontos, com mensagem curta em português.
- Push na `main` pode publicar na Vercel.

## Este arquivo

Mudou uma regra daqui? Troque a linha velha no mesmo commit. Não acumule histórico.
