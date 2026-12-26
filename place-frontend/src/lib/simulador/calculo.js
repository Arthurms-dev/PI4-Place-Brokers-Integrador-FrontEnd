// Cálculo do simulador: funções puras, sem tela, sem rede e sem guardar nada.
// Os arredondamentos seguem as simulações da Caixa usadas nos testes.
import { regrasEm, segurosDaLinha } from "./regras";
import { buscarMunicipio } from "./municipiosPE";

const arred = (x, casas) => Math.round(x * 10 ** casas + 1e-6) / 10 ** casas;
const centavos = (x) => arred(x, 2);
// Juros e prestação: a Caixa arredonda em 4 casas e depois em 2.
const centavosDuplo = (x) => centavos(arred(x, 4));

export function hojeISO(data = new Date()) {
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}-${String(data.getDate()).padStart(2, "0")}`;
}

/** Soma meses mantendo o dia; em mês curto, usa o último dia. */
export function somarMeses(iso, meses) {
  const [a, m, d] = iso.split("-").map(Number);
  const total = a * 12 + (m - 1) + meses;
  const ano = Math.floor(total / 12);
  const mes = (total % 12) + 1;
  const dia = Math.min(d, new Date(Date.UTC(ano, mes, 0)).getUTCDate());
  return `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

function idadeEmMeses(nascimento, data) {
  const [an, mn, dn] = nascimento.split("-").map(Number);
  const [a, m, d] = data.split("-").map(Number);
  return (a - an) * 12 + (m - mn) - (d < dn ? 1 : 0);
}
const idadeEm = (nascimento, data) => Math.floor(idadeEmMeses(nascimento, data) / 12);

/** Taxa do MIP em fração ao mês. A última faixa vai até 80 anos, idade em que o financiamento acaba. */
const taxaMip = (seguro, idade) => seguro.mip.find(([ate]) => idade <= ate)[1] / 100;

export function jurosNominais({ renda, cotista }, regras) {
  const faixa = regras.juros.find((f) => renda <= f.rendaAte);
  if (!faixa) return null;
  return cotista ? faixa.cotista : faixa.naoCotista;
}

const tetoNovo = (municipio, regras) => regras.tetoPorPorte?.[municipio.recorte][municipio.porte - 1];

export function tetoDoImovel({ renda, municipio }, regras) {
  const { rendaDoMunicipioAte, faixas } = regras.tetoImovel;
  if (renda <= rendaDoMunicipioAte) return tetoNovo(municipio, regras) ?? municipio.teto;
  return faixas.find((f) => renda <= f.rendaAte)?.teto ?? null;
}

/** A última parcela vence até a idade limite; por isso o mês de idade já começado conta inteiro. */
function prazoMaximoPara(nascimento, data, regras) {
  const mesComecado = data.slice(8) === nascimento.slice(8) ? 0 : 1;
  return Math.min(regras.prazoMaximo, regras.idadeMaisPrazoMeses - idadeEmMeses(nascimento, data) - mesComecado);
}

/** O que já dá para saber antes de terminar as perguntas; null no que ainda falta. */
export function previa({ valorImovel, renda, cidade, nascimento, cotista, unipessoal, jaTeveSubsidio }, data = hojeISO()) {
  const regras = regrasEm(data);
  const municipio = buscarMunicipio(cidade);
  const juros = renda && cotista != null ? jurosNominais({ renda, cotista }, regras) : null;
  return {
    acimaDaRenda: renda > regras.juros.at(-1).rendaAte,
    teto: renda ? tetoDoImovel({ renda, municipio }, regras) : null,
    juros,
    prazo: nascimento && nascimento <= data ? Math.max(0, prazoMaximoPara(nascimento, data, regras)) : null,
    subsidio: juros && valorImovel && unipessoal != null && jaTeveSubsidio != null
      ? calcularSubsidio({ renda, valorImovel, municipio, juros, unipessoal, jaTeveSubsidio }, regras)
      : null,
  };
}

/** Desconto do FGTS (IN 48/2022, arts. 53 e 54). A área do imóvel não entra, como no simulador da Caixa. */
export function calcularSubsidio({ renda, valorImovel, municipio, juros, unipessoal, jaTeveSubsidio, usado = false }, regras) {
  const s = regras.subsidio;
  if (jaTeveSubsidio || renda > s.rendaAte) return 0;

  // Abaixo da renda mínima da fórmula vale o desconto cheio; acima da máxima, o menor.
  const r = Math.min(Math.max(renda, s.rendaMax), s.rendaMin);
  const b = (2 * s.descontoMax * (s.descontoMin / s.descontoMax - 1)) / (s.rendaMin - s.rendaMax);
  const a = -b / (2 * (s.rendaMin - s.rendaMax));
  const fatorRenda = a * (r - s.rendaMax) ** 2 + b * (r - s.rendaMax) + s.descontoMax;

  const j = juros / 1200;
  const potencia = (1 + j) ** s.meses;
  const financiavel = (s.parcelaDaRenda * renda * (potencia - 1)) / (potencia * j);
  const valor = Math.min(valorImovel, s.limiteImovel * municipio.teto);
  const demanda = 10 - 40 * (financiavel / valor - 0.5);
  const fatorDemanda = Math.max(-s.pesoMaximo, Math.min(s.pesoMaximo, demanda));

  let desconto = fatorRenda * (1 + (s.fatorUF + fatorDemanda) / 100) * s.fatorRecorte[municipio.recorte][municipio.porte - 1];
  desconto = Math.min(desconto, s.teto);
  if (unipessoal) desconto *= s.unipessoal;
  if (usado) desconto *= s.usado;
  return desconto >= s.minimo ? Math.floor(desconto) : 0;
}

/** Fração do financiamento paga na 1ª prestação (amortização + juros). */
function fatorPrimeiraPrestacao(sistema, i, n) {
  return sistema === "PRICE" ? i / (1 - (1 + i) ** -n) : 1 / n + i;
}

/** Parcelas mês a mês. */
export function montarParcelas({ financiamento, valorImovel, juros, prazo, sistema, seguro, nascimento, data, taxaAdministracao }) {
  const i = juros / 1200;
  const fixa = centavosDuplo(financiamento * fatorPrimeiraPrestacao("PRICE", i, prazo));
  const amortizacaoSac = centavosDuplo(financiamento / prazo);
  const dfiMensal = centavos((valorImovel * seguro.dfi) / 100);
  const parcelas = [];
  let saldo = financiamento;

  for (let numero = 1; numero <= prazo; numero++) {
    const ultima = numero === prazo;
    const vencimento = somarMeses(data, numero);
    const jurosDoMes = centavosDuplo(saldo * i);
    const amortizacao = sistema === "SAC" ? amortizacaoSac : ultima ? saldo : centavos(fixa - jurosDoMes);
    saldo = ultima ? 0 : centavos(saldo - amortizacao);

    const taxa = ultima ? 0 : taxaMip(seguro, idadeEm(nascimento, vencimento));
    const mip = centavos(saldo * taxa);
    const dfi = ultima ? 0 : dfiMensal;
    const prestacao = centavos(amortizacao + jurosDoMes);
    parcelas.push({
      numero, vencimento, prestacao, amortizacao, juros: jurosDoMes, mip, dfi, taxaAdministracao,
      total: centavos(prestacao + mip + dfi + taxaAdministracao), saldo,
    });
  }
  return parcelas;
}

/** Taxa anual que iguala o valor recebido às parcelas, em %. */
function taxaAnual(recebido, valores) {
  let min = 0;
  let max = 0.1;
  for (let k = 0; k < 60; k++) {
    const i = (min + max) / 2;
    const presente = valores.reduce((soma, v, n) => soma + v / (1 + i) ** (n + 1), 0);
    if (presente > recebido) min = i;
    else max = i;
  }
  return ((1 + min) ** 12 - 1) * 100;
}

const seguroNaAssinatura = (seguro, { financiamento, valorImovel, nascimento, data }) =>
  centavos(financiamento * taxaMip(seguro, idadeEm(nascimento, data)) + (valorImovel * seguro.dfi) / 100);

const primeiraParcela = (seguro, contrato) => centavos(
  contrato.financiamento * fatorPrimeiraPrestacao(contrato.sistema, contrato.juros / 1200, contrato.prazo)
  + contrato.taxaAdministracao + seguroNaAssinatura(seguro, contrato),
);

/** Parcelas, total, CET e CESH de um contrato com o seguro dado. */
export function detalharSeguro(seguro, contrato, regras) {
  const { financiamento, subsidio } = contrato;
  const seguroAVista = seguroNaAssinatura(seguro, contrato);
  const parcelas = montarParcelas({ ...contrato, seguro });
  const recebido = financiamento + subsidio - seguroAVista - (contrato.tarifaAvaliacao ?? financiamento * regras.tarifaAvaliacao);
  const segurosPresente = parcelas.reduce((soma, p) => soma + (p.mip + p.dfi) / (1 + regras.descontoCeshMensal) ** p.numero, 0);
  return {
    id: seguro.id,
    rotulo: seguro.rotulo,
    primeiraParcela: primeiraParcela(seguro, contrato),
    parcelas,
    ultimaParcela: parcelas.at(-1).total,
    total: centavos(parcelas.reduce((soma, p) => soma + p.total, 0)),
    cet: arred(taxaAnual(recebido, parcelas.map((p) => p.total)), 2),
    cesh: arred((segurosPresente / financiamento) * 100, 2),
  };
}

const naoAtende = (motivo, mais) => ({ ok: false, motivo, ...mais });
/** Taxa efetiva ao ano → nominal ao ano, em %. */
const nominal = (efetiva) => arred(1200 * ((1 + efetiva / 100) ** (1 / 12) - 1), 4);

/** Juros, cota e tarifa da linha escolhida, ou por que o cliente não entra nela. */
function condicoesDaLinha(dados, municipio, regras) {
  const { linha = "mcmv", valorImovel, renda, cotista, sistema = "SAC" } = dados;
  if (linha !== "sbpe") {
    if (dados.temOutroImovel) return naoAtende("outro_imovel");
    if (dados.temFinanciamento) return naoAtende("outro_financiamento");
  }
  if (linha === "mcmv") {
    const juros = jurosNominais({ renda, cotista }, regras);
    if (juros == null) return naoAtende("renda");
    const teto = tetoDoImovel({ renda, municipio }, regras);
    return valorImovel > teto ? naoAtende("teto", { teto }) : { ok: true, juros, cota: regras.cota };
  }
  const l = regras.linhas[linha];
  if (linha === "pro_cotista" && !cotista) return naoAtende("cotista");
  if (valorImovel > l.tetoImovel) return naoAtende("teto", { teto: l.tetoImovel });
  // No SBPE a tarifa de avaliação é um valor fixo, em reais, e só existe quando a Caixa não financia a obra.
  return linha === "sbpe"
    ? { ok: true, juros: nominal(dados.jurosEfetivos || l.jurosEfetivos), cota: (dados.obraCaixa ? l.cotaObraCaixa : l.cota)[sistema], prazoMaximo: l.prazoMaximo[sistema], tarifaAvaliacao: dados.obraCaixa ? 0 : l.tarifaAvaliacao }
    : { ok: true, juros: l.juros, cota: l.cota[sistema] };
}

/**
 * Simula a compra de imóvel residencial novo em Pernambuco, na linha de crédito escolhida.
 * @param {{ linha?: "mcmv"|"pro_cotista"|"sbpe", jurosEfetivos?: number, obraCaixa?: boolean, valorImovel: number, cidade: string, renda: number,
 *   nascimento: string, cotista: boolean, unipessoal: boolean,
 *   jaTeveSubsidio?: boolean, temOutroImovel?: boolean, temFinanciamento?: boolean, entrada?: number, parcelaMaxima?: number,
 *   prazo?: number, sistema?: "SAC"|"PRICE", data?: string, resumo?: boolean }} dados nascimento e data em AAAA-MM-DD; use o participante mais velho
 */
export function simular(dados) {
  const { linha = "mcmv", valorImovel, renda, nascimento, unipessoal, entrada = 0, parcelaMaxima, sistema = "SAC", data = hojeISO() } = dados;
  const regras = regrasEm(data);
  const municipio = buscarMunicipio(dados.cidade);
  if (!municipio) return naoAtende("cidade");
  if (!(valorImovel > 0) || !(renda > 0)) return naoAtende("valores");
  if (idadeEm(nascimento, data) < 18) return naoAtende("idade");
  const condicoes = condicoesDaLinha(dados, municipio, regras);
  if (!condicoes.ok) return condicoes;
  const { juros, cota, tarifaAvaliacao } = condicoes;
  const mcmv = linha === "mcmv";

  const prazoMaximo = Math.min(prazoMaximoPara(nascimento, data, regras), condicoes.prazoMaximo ?? Infinity);
  if (prazoMaximo < 1) return naoAtende("idade");
  const prazo = Math.min(dados.prazo || prazoMaximo, prazoMaximo);
  const idade = idadeEm(nascimento, data);

  const subsidio = mcmv ? calcularSubsidio({ renda, valorImovel, municipio, juros, unipessoal, jaTeveSubsidio: dados.jaTeveSubsidio }, regras) : 0;
  const taxaAdministracao = mcmv && renda <= regras.rendaSemTaxaAdministracao && !dados.jaTeveSubsidio ? 0 : regras.taxaAdministracao;

  const opcoesDeSeguro = segurosDaLinha(linha, regras);
  // Quanto cabe na renda: a 1ª parcela com o seguro mais caro não passa do limite.
  const limiteParcela = Math.min(renda * regras.comprometimento, parcelaMaxima || Infinity);
  const fator = fatorPrimeiraPrestacao(sistema, juros / 1200, prazo);
  const pelaRenda = Math.min(
    ...opcoesDeSeguro.map((s) => (limiteParcela - taxaAdministracao - centavos((valorImovel * s.dfi) / 100)) / (fator + taxaMip(s, idade))),
  );
  const pelaCota = valorImovel * cota;
  const pelaEntrada = valorImovel - subsidio - entrada;
  const financiamento = Math.floor(Math.min(pelaRenda, pelaCota, pelaEntrada) * 100 + 1e-6) / 100;
  if (financiamento <= 0) return naoAtende("sem_financiamento");
  const limitadoPelaRenda = pelaRenda < Math.min(pelaCota, pelaEntrada);

  const contrato = { financiamento, valorImovel, juros, prazo, sistema, nascimento, data, taxaAdministracao, subsidio, tarifaAvaliacao };
  // `resumo`: só entrada e primeira parcela, para comparar muitos imóveis sem montar as parcelas de cada um.
  if (dados.resumo) {
    return { ok: true, limitadoPelaRenda, entrada: centavos(valorImovel - subsidio - financiamento), parcela: Math.min(...opcoesDeSeguro.map((s) => primeiraParcela(s, contrato))) };
  }
  const seguros = opcoesDeSeguro.map((seguro) => detalharSeguro(seguro, contrato, regras));

  return {
    ok: true,
    linha,
    valorImovel,
    subsidio,
    financiamento,
    entrada: centavos(valorImovel - subsidio - financiamento),
    cota,
    taxaAdministracao,
    sistema,
    prazo,
    prazoMaximo,
    jurosNominais: juros,
    jurosEfetivos: arred(((1 + juros / 1200) ** 12 - 1) * 100, 2),
    seguros,
    regrasConferidas: data <= regras.conferidoAte,
    // O que ainda está com o número de 2026 e precisa de confirmação.
    subsidioSemNorma: Boolean(regras.subsidioSemNorma) && subsidio > 0,
    tetoSemNorma: mcmv && renda <= regras.tetoImovel.rendaDoMunicipioAte && Boolean(regras.tetoPorPorte) && !tetoNovo(municipio, regras),
  };
}

const PASSO_DA_RENDA = 50;
const MAIOR_RENDA = 100000;

/**
 * Menor renda, de R$ 50 em R$ 50, que chega na entrada desejada ou, sem entrada desejada, na menor que a linha permite.
 * Testa renda por renda porque os juros e o subsídio mudam no caminho. `null`: nessa linha não dá.
 */
export function rendaNecessaria(dados, entradaDesejada = 0) {
  for (let renda = Math.ceil(dados.renda / PASSO_DA_RENDA) * PASSO_DA_RENDA; renda <= MAIOR_RENDA; renda += PASSO_DA_RENDA) {
    const s = simular({ ...dados, renda, entrada: 0, parcelaMaxima: null, resumo: true });
    if (!s.ok) return null;
    if (!s.limitadoPelaRenda || s.entrada <= entradaDesejada) return { renda, entrada: s.entrada };
  }
  return null;
}

/** Juros e TR do mês sobre o que o banco já liberou para a obra. Taxas em %: juros ao ano, TR ao mês. */
export function jurosDaObra(liberado, juros, tr) {
  const correcao = (liberado * tr) / 100;
  return correcao + ((liberado + correcao) * juros) / 1200;
}

/**
 * Encargo de cada mês até as chaves: juros e TR, seguro de vida e taxa. Não abate a dívida.
 * O terreno é liberado na assinatura; o resto sobe por igual, do que está pronto hoje até a obra inteira no último mês.
 */
export function encargosDaObra({ financiamento, juros, taxaAdministracao, seguro, nascimento, meses, pronto = 0, data = hojeISO() }) {
  const { tr, terreno } = regrasEm(data).obra;
  return Array.from({ length: meses }, (_, k) => {
    const feito = pronto + ((1 - pronto) * (k + 1)) / meses;
    const liberado = financiamento * (terreno + (1 - terreno) * feito);
    const mip = liberado * taxaMip(seguro, idadeEm(nascimento, somarMeses(data, k + 1)));
    return centavos(jurosDaObra(liberado, juros, tr) + mip + taxaAdministracao);
  });
}

/** Meses que faltam para a entrega prevista; 0 para imóvel pronto ou sem previsão. */
export function mesesAteAsChaves(empreendimento, data = hojeISO()) {
  const entrega = empreendimento?.previsao_entrega;
  if (!entrega || empreendimento.status === "pronto") return 0;
  return Math.min(60, Math.max(0, idadeEmMeses(`${data.slice(0, 7)}-01`, `${entrega.slice(0, 7)}-01`)));
}

/** Os empreendimentos que este cliente consegue comprar nesta linha, da menor entrada para a maior. */
export function imoveisQueCabem(dados, empreendimentos, sistema) {
  return empreendimentos
    .filter((e) => (e.segmento === "mcmv") === ((dados.linha ?? "mcmv") === "mcmv") && e.disponivel !== false && Number(e.preco_min) > 0 && String(e.id) !== dados.empreendimentoId)
    .map((e) => ({ empreendimento: e, ...simular({ ...dados, valorImovel: Number(e.preco_min), cidade: e.cidade, sistema, resumo: true }) }))
    .filter((x) => x.ok)
    .sort((a, b) => a.entrada - b.entrada);
}
