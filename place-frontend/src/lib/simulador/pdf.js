// PDF do resultado, gerado no próprio aparelho e enviado à construtora quando o cliente gosta. Leva as respostas da simulação e,
// se o corretor escrever, o nome e a unidade. CPF e telefone não entram: vão com os documentos.
import { jsPDF } from "jspdf";
import logo from "@/assets/logo-texto-escuro.svg";
import { hojeISO } from "./calculo";
import { avisoDaLinha, AVISO_SBPE, AVISO_MORAR_BEM, composicao, dataBR, nomeDaLinha, porcento, prazoEmAnos, reais } from "./texto";

const MARGEM = 18;
const DIREITA = 210 - MARGEM;
const AZUL = "#0b203b";
const CINZA = "#5b6880";
const LINHA = "#d9dfe8";
const OURO = "#a8743a";
// O branco do Morar Bem some no papel.
const corNoPapel = (parte) => (parte.id === "morar_bem" ? "#9aa9c2" : parte.cor);

async function logoEmPng() {
  const img = new Image();
  img.src = logo;
  await img.decode();
  const tela = document.createElement("canvas");
  tela.width = 758;
  tela.height = 516;
  tela.getContext("2d").drawImage(img, 0, 0, tela.width, tela.height);
  return tela.toDataURL("image/png");
}

export function montarPdf({ resultado: r, seguro, dados, corretor, cliente = {}, vezes = 1, documentacao = 0, morarBem, fgts, empreendimento }, imagemLogo) {
  const doc = new jsPDF({ compress: true });
  const hoje = dataBR(hojeISO());
  const texto = (t, x, y, { tamanho = 10, cor = AZUL, forte = false, alinhar = "left", largura } = {}) => {
    doc.setFont("helvetica", forte ? "bold" : "normal").setFontSize(tamanho).setTextColor(cor);
    // O jsPDF não tem o espaço especial que vem entre "R$" e o número.
    doc.text(String(t).replace(/\u00a0/g, " "), x, y, { align: alinhar, maxWidth: largura });
  };
  const risco = (y) => doc.setDrawColor(LINHA).setLineWidth(0.25).line(MARGEM, y, DIREITA, y);

  if (imagemLogo) doc.addImage(imagemLogo, "PNG", MARGEM, 12, 32, 21.8);
  texto("Simulação de financiamento", DIREITA, 21, { tamanho: 15, forte: true, alinhar: "right" });
  texto(`Feita em ${hoje}${corretor ? ` por ${corretor}` : ""}`, DIREITA, 27.5, { cor: CINZA, alinhar: "right" });
  risco(40);

  texto(empreendimento ?? "Imóvel residencial novo", MARGEM, 50, { tamanho: 13, forte: true });
  texto(`${cliente.unidade ? `${cliente.unidade}. ` : ""}${dados.cidade}, PE. Valor do imóvel: ${reais(r.valorImovel)}`, MARGEM, 56, { cor: CINZA });

  texto("Primeira parcela", MARGEM, 70, { cor: CINZA });
  texto(reais(seguro.primeiraParcela), MARGEM, 81, { tamanho: 28, forte: true, cor: OURO });
  texto(`Última parcela de ${reais(seguro.ultimaParcela)}, em ${prazoEmAnos(r.prazo)} (${r.prazo} meses). ${r.sistema === "SAC" ? "Tabela SAC, a parcela diminui." : "Tabela Price: só o seguro varia."}`, MARGEM, 88.5, { cor: CINZA });

  // Faixa com quem paga cada parte do imóvel.
  const partes = composicao(r, morarBem, fgts);
  let x = MARGEM;
  for (const p of partes) {
    const largura = ((DIREITA - MARGEM) * p.valor) / r.valorImovel;
    doc.setFillColor(corNoPapel(p)).rect(x, 98, largura, 9, "F");
    x += largura;
  }
  let y = 116;
  for (const p of partes) {
    doc.setFillColor(corNoPapel(p)).rect(MARGEM, y - 3, 3.5, 3.5, "F");
    texto(p.rotulo, MARGEM + 7, y);
    texto(porcento((p.valor / r.valorImovel) * 100), 128, y, { cor: CINZA, alinhar: "right" });
    texto(reais(p.valor), DIREITA, y, { forte: true, alinhar: "right" });
    y += 7;
  }
  if (morarBem) {
    texto(`Morar Bem: ${AVISO_MORAR_BEM.toLowerCase()}`.replace("cehab", "Cehab"), MARGEM, y, { tamanho: 8.5, cor: CINZA });
    y += 6;
  }

  // Duas colunas de rótulo e valor, como uma ficha.
  const MEIO = 105;
  const ficha = (titulo, itens) => {
    y += 7;
    texto(titulo, MARGEM, y, { tamanho: 12, forte: true });
    y += 3;
    itens.forEach(([rotulo, valor], i) => {
      const [de, ate] = i % 2 ? [MEIO + 4, DIREITA] : [MARGEM, MEIO - 4];
      doc.setDrawColor(LINHA).setLineWidth(0.25).line(de, y, ate, y);
      texto(rotulo, de, y + 5, { tamanho: 9, cor: CINZA });
      texto(valor, ate, y + 5, { tamanho: 9, alinhar: "right" });
      if (i % 2 || i === itens.length - 1) y += 7.5;
    });
  };
  const doCliente = r.entrada - Math.min(r.entrada, (morarBem || 0) + (fgts || 0));
  const simNao = (v) => (v ? "Sim" : "Não");
  ficha("Condições", [
    ["Linha de crédito", nomeDaLinha(r.linha)],
    ["Seguro considerado", seguro.rotulo],
    ["Juros nominais", `${porcento(r.jurosNominais)} ao ano`],
    ["Juros efetivos", `${porcento(r.jurosEfetivos)} ao ano`],
    ["Custo total (CET)", `${porcento(seguro.cet)} ao ano`],
    ["Custo dos seguros (CESH)", porcento(seguro.cesh)],
    ["Soma das parcelas", reais(seguro.total)],
    ["Correção do saldo", "TR, fora das parcelas"],
    ...(vezes > 1 && doCliente > 0 ? [["Entrada dividida", `${vezes} vezes de ${reais(doCliente / vezes)}`]] : []),
    ...(documentacao ? [["ITBI e cartório (estimativa)", reais(documentacao)]] : []),
  ]);
  ficha("Comprador", [
    ...(cliente.nome ? [["Nome", cliente.nome]] : []),
    ["Renda bruta da família", reais(dados.renda)],
    ["Nascimento (o mais velho)", dataBR(dados.nascimento)],
    ["3 anos ou mais de FGTS", simNao(dados.cotista)],
    ["Mais de um comprador ou dependente", simNao(!dados.unipessoal)],
    ["Já recebeu subsídio", simNao(dados.jaTeveSubsidio)],
    ["Tem imóvel na cidade", simNao(dados.temOutroImovel)],
    ["Tem financiamento ativo", simNao(dados.temFinanciamento)],
  ]);
  if (r.linha === "sbpe") texto(AVISO_SBPE, MARGEM, 257, { tamanho: 8.5, cor: CINZA });
  doc.setFillColor("#fbf3e6").rect(MARGEM, 262, DIREITA - MARGEM, 14, "F");
  texto(avisoDaLinha(r.linha), MARGEM + 5, 270.4, { tamanho: 10.5, forte: true });

  const colunas = [["Nº", MARGEM, "left"], ["Vencimento", 32, "left"], ["Amortização", 84, "right"], ["Juros", 108, "right"], ["Seguros e taxa", 137, "right"], ["Parcela", 163, "right"], ["Saldo", DIREITA, "right"]];
  const POR_PAGINA = 47;
  seguro.parcelas.forEach((p, i) => {
    const naPagina = i % POR_PAGINA;
    if (naPagina === 0) {
      doc.addPage();
      if (i === 0) texto("Parcelas mês a mês", MARGEM, 17, { tamanho: 12, forte: true });
      colunas.forEach(([t, cx, alinhar]) => texto(t, cx, 25, { tamanho: 8, cor: CINZA, alinhar }));
      risco(27.5);
    }
    const ly = 32.5 + naPagina * 5.25;
    if (naPagina % 2) doc.setFillColor("#f5f7fa").rect(MARGEM - 2, ly - 3.7, DIREITA - MARGEM + 4, 5.25, "F");
    const valores = [p.numero, dataBR(p.vencimento), reais(p.amortizacao), reais(p.juros), reais(p.mip + p.dfi + p.taxaAdministracao), reais(p.total), reais(p.saldo)];
    valores.forEach((v, c) => texto(v, colunas[c][1], ly, { tamanho: 8.5, alinhar: colunas[c][2], forte: c === 5 }));
  });

  const paginas = doc.getNumberOfPages();
  for (let n = 1; n <= paginas; n++) {
    doc.setPage(n);
    texto(n === 1 ? "Não vale como proposta nem reserva." : avisoDaLinha(r.linha), MARGEM, 288, { tamanho: 8, cor: CINZA });
    texto(`${n} de ${paginas}`, DIREITA, 288, { tamanho: 8, cor: CINZA, alinhar: "right" });
  }
  return doc;
}

const nomeDoArquivo = () => `Simulacao Place ${dataBR(hojeISO()).replaceAll("/", "-")}.pdf`;

export async function baixarPdf(dados) {
  montarPdf(dados, await logoEmPng()).save(nomeDoArquivo());
}

/** Abre a janela de compartilhar do celular (WhatsApp, e-mail) com o PDF. Se o aparelho não deixar, baixa. */
export async function enviarPdf(dados) {
  const doc = montarPdf(dados, await logoEmPng());
  const arquivo = new File([doc.output("blob")], nomeDoArquivo(), { type: "application/pdf" });
  try {
    await navigator.share({ files: [arquivo] });
  } catch (erro) {
    if (erro.name !== "AbortError") doc.save(nomeDoArquivo());
  }
}
