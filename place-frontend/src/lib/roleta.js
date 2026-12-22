// Textos da roleta de leads para as telas (mesmas regras do back).

const FUSO = "America/Recife";

/** "08:42" no horário de Recife. */
export function horaRecife(iso) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

/** "quinta-feira, 29 de outubro" */
export function diaPorExtenso(dia) {
  if (!dia) return "";
  const [a, m, d] = dia.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(new Date(Date.UTC(a, m - 1, d)));
}

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

/**
 * Card "Roleta de hoje" do corretor.
 * @returns {{ tom: "ok" | "aviso" | "neutro", titulo: string, detalhe: string } | null}
 */
export function situacaoDoCorretor(minha) {
  if (!minha) return null;
  const { chegada, horario, iniciada, recebidosHoje = 0 } = minha;
  const situacao = horario?.situacao;

  if (!chegada) {
    if (situacao === "chegada") {
      return { tom: "aviso", titulo: "Você ainda não está na lista de hoje", detalhe: "Avise a recepção quando chegar. A lista principal fecha às 09h05." };
    }
    if (situacao === "distribuindo" && horario.reservaAberta) {
      return { tom: "aviso", titulo: "Você ainda não está na lista de hoje", detalhe: "Avise a recepção: até as 10h você entra na reserva." };
    }
    if (situacao === "distribuindo") {
      return { tom: "neutro", titulo: "Você não está na roleta de hoje", detalhe: "A lista de chegada fechou às 10h." };
    }
    return null;
  }

  if (!chegada.apto) {
    return {
      tom: "neutro",
      titulo: `Chegou às ${horaRecife(chegada.chegouEm)}, depois do fechamento da lista`,
      detalhe: horaRecife(chegada.chegouEm) >= "10:00"
        ? "Para receber leads hoje, peça a liberação ao seu gerente ou diretor. Leads que já são seus continuam com você."
        : "Hoje você não recebe leads da roleta. Leads que já são seus continuam com você.",
    };
  }

  const recebidos = recebidosHoje > 0 ? ` · ${plural(recebidosHoje, "lead recebido", "leads recebidos")} hoje` : "";
  if (chegada.reserva) {
    return {
      tom: "ok",
      titulo: `Roleta de hoje: você está na reserva (nº ${chegada.ordem})`,
      detalhe: `Chegou às ${horaRecife(chegada.chegouEm)}${recebidos}. Você recebe os leads dos seus focos quando todos da lista principal com o mesmo foco tiverem recebido 2.`,
    };
  }
  return {
    tom: "ok",
    titulo: `Roleta de hoje: você é o nº ${chegada.ordem}`,
    detalhe: `Chegou às ${horaRecife(chegada.chegouEm)}${recebidos}. ${
      iniciada ? "A roleta está distribuindo: fique de olho em Meus leads." : "A distribuição começa quando a lista fechar, às 09h05."
    }`,
  };
}

/** Por que um lead ainda está sem corretor, para a recepção entender. */
export function motivoAguardando(painel) {
  if (!painel) return "";
  if (painel.horario?.situacao === "fechada") return painel.horario.mensagem;
  if (!painel.iniciada && painel.horario?.situacao === "chegada") return "Esperando a lista fechar (às 09h05 ou no botão).";
  if (!painel.iniciada) return "A roleta não começou hoje (ninguém apto às 09h05). Atribua manualmente em Leads.";
  return "Sem corretor apto com foco no empreendimento (ou o lead está sem empreendimento e sem segmento). Atribua manualmente em Leads.";
}

/** Quando o lead entrou na roleta (o devolvido entra de novo); a API antiga só manda criadoEm. */
export const naRoletaDesde = (l) => l.naRoletaDesde ?? l.criadoEm;

const MINUTOS_PARADO = 30;
const DIA_MS = 24 * 60 * 60 * 1000;

/**
 * Avisos no topo da Roleta do dia (recepção/admin):
 * - parados: lead sem corretor há mais de 30 min com a roleta distribuindo (algo travou);
 * - expirando: lead há 6 dias ou mais na roleta, que sai da fila de distribuição aos 7 dias.
 * @returns {string[]} frases prontas para a tela; vazio quando não há o que avisar.
 */
export function avisosDaRoleta(painel, agora = Date.now()) {
  if (!painel?.aguardando?.length) return [];
  const avisos = [];
  const idade = (l) => agora - new Date(naRoletaDesde(l)).getTime();
  const lista = (ls) => ls.slice(0, 3).map((l) => l.nome).join(", ") + (ls.length > 3 ? ` e mais ${ls.length - 3}` : "");

  if (painel.horario?.situacao === "distribuindo") {
    const parados = painel.aguardando.filter((l) => idade(l) > MINUTOS_PARADO * 60 * 1000);
    if (parados.length) {
      avisos.push(`${parados.length === 1 ? "1 lead está parado" : `${parados.length} leads estão parados`} há mais de ${MINUTOS_PARADO} min sem corretor: ${lista(parados)}.`);
    }
  }
  const expirando = painel.aguardando.filter((l) => idade(l) >= 6 * DIA_MS);
  if (expirando.length) {
    avisos.push(`${expirando.length === 1 ? "1 lead sai" : `${expirando.length} leads saem`} da fila da roleta em menos de 1 dia: ${lista(expirando)}. Atribua em Leads.`);
  }
  return avisos;
}
