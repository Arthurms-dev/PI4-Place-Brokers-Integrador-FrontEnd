import { api } from "@/lib/apiClient";
import { textoDoConsentimento } from "@/lib/consentimento";
import { SEGMENTOS } from "@/lib/precoCatalogo";
import { linhaDoPedido } from "@/lib/prontosEUsados";
import { linhaDeOrigem, utmsDaSessao } from "@/lib/utm";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** @param {{ nome: string, email: string, telefone: string, empreendimento?: { id: string|number, title: string } | null, segmento?: string }} dados */
export async function enviarLead({ nome, email, telefone, empreendimento, website = "", canal = "", consentimento = null, preferencia = "", detalhes = "", imovel = "", segmento = "" }) {
  const pedido = linhaDoPedido(detalhes);
  // Campanha de onde o visitante veio (utm_* da URL de entrada), se houver.
  const origem = linhaDeOrigem(utmsDaSessao());
  const corpo = {
    nome, email, telefone, website,
    mensagem: (empreendimento ? `Interesse em: ${empreendimento.title}` : `Interesse geral${segmento ? `: ${SEGMENTOS[segmento]}` : ""} (ainda não escolheu um empreendimento)`)
      + (canal ? ` — via ${canal}` : "")
      // Prontos e usados: o que o cliente procura (bairro, quartos, valor), para o corretor buscar nos parceiros.
      + (pedido ? `\n${pedido}` : "")
      // Quem quer vender: o resumo do imóvel (tipo, bairro, quartos, valor), para o corretor marcar a avaliação.
      + (imovel ? `\n${imovel}` : "")
      // O corretor sabe se o cliente quer reunião ou fechar online (aí manda valores e tabela direto).
      + (preferencia === "online" ? "\nPrefere receber os valores e resolver online" : preferencia === "conversar" ? "\nPrefere conversar com um especialista" : "")
      + (consentimento ? `\n${textoDoConsentimento(consentimento)}` : "")
      + (origem ? `\n${origem}` : ""),
  };
  if (empreendimento && UUID.test(String(empreendimento.id))) corpo.empreendimentoId = empreendimento.id;
  if (!empreendimento && segmento) corpo.segmento = segmento;
  return (await api.post("/leads", corpo, { auth: false })).lead;
}
