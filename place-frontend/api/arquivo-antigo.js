// Arquivo de /assets/ que não existe mais (versão antiga do site). Sem esta função, o cache de 1 ano do
// vercel.json valeria também para o erro 404, e o navegador guardaria o erro mesmo se o arquivo voltasse.
export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.status(404).send("Arquivo não encontrado");
}
