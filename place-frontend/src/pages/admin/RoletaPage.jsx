import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { usePageTitle } from "@/hooks/usePageTitle";
import { cn } from "@/lib/cn";
import { tempoDesde } from "@/lib/atendimento";
import { SEGMENTOS } from "@/lib/precoCatalogo";
import { avisosDaRoleta, diaPorExtenso, horaRecife, motivoAguardando, naRoletaDesde } from "@/lib/roleta";
import {
  carregarRoletaHoje,
  definirApto,
  distribuirAgora,
  iniciarRoleta,
  marcarChegada,
  removerChegada,
} from "@/services/roleta";

const norm = (s = "") => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const ATUALIZAR_A_CADA = 30 * 1000;
const UM_DIA = 24 * 60 * 60 * 1000;
/** Lead esperando há mais de 1 dia: precisa de alguém olhar. */
const parado = (l) => Date.now() - new Date(naRoletaDesde(l)).getTime() > UM_DIA;
const primeiraMaiuscula = (t = "") => t.charAt(0).toLocaleUpperCase("pt-BR") + t.slice(1);

function Situacao({ painel }) {
  const { situacao, mensagem } = painel.horario;
  const cor = situacao === "fechada" ? "border-line text-ink-2" : situacao === "chegada" ? "border-gold/50 text-gold" : "border-ok/50 text-ok";
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[13px]", cor)}>
      <Icon name="clock" className="size-3.5" />
      {mensagem}
    </span>
  );
}

/** Três situações de quem chegou: lista principal (até 09h05), reserva (até 10h) e fora da lista. */
const LISTA = {
  principal: { rotulo: "Principal", cor: "text-gold" },
  reserva: { rotulo: "Reserva", cor: "text-info" },
  fora: { rotulo: "Fora da lista", cor: "text-ink-3" },
};
const listaDe = (c) => (!c.apto ? "fora" : c.reserva ? "reserva" : "principal");

function LinhaChegada({ c, ocupado, onApto, onRemover }) {
  const [confirmar, setConfirmar] = useState(false);
  // Chegou depois das 10h: quem libera é o gerente ou o diretor (a API também barra).
  const semPermissao = c.depoisDas10 && !c.apto && !c.podeLiberar;
  return (
    <li className={cn("flex items-center gap-3 py-2.5 pr-1", semPermissao && "flex-wrap gap-y-1.5")}>
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-full text-[14px] font-bold", c.apto ? "bg-gold/15 text-gold" : "bg-white/5 text-ink-3")}>
        {c.ordem}
      </span>
      <span className="min-w-0 flex-1">
        <b className="block truncate text-base font-semibold">{c.nome}</b>
        <small className="block text-sm text-ink-2">
          <span className={cn("mr-2 font-semibold", LISTA[listaDe(c)].cor)}>{LISTA[listaDe(c)].rotulo}</span>
          Chegou às {horaRecife(c.chegouEm)}
          {c.recebidos > 0 && `, ${c.recebidos} lead${c.recebidos > 1 ? "s" : ""} hoje`}
        </small>
      </span>
      <button
        type="button"
        disabled={ocupado || semPermissao}
        onClick={() => onApto(!c.apto)}
        aria-pressed={c.apto}
        title={semPermissao ? `Quem libera: ${c.quemLibera}` : c.apto ? "Tirar da roleta de hoje" : "Colocar na roleta de hoje"}
        className={cn(
          "h-11 shrink-0 rounded-full border px-3.5 text-[13px] font-medium disabled:opacity-50",
          c.apto ? "border-ok/50 bg-ok/10 text-ok" : "border-line text-ink-3",
        )}
      >
        {c.apto ? "Apto" : "Não apto"}
      </button>
      {confirmar ? (
        <button type="button" disabled={ocupado} onClick={onRemover} onBlur={() => setConfirmar(false)}
          className="h-11 shrink-0 rounded-full border border-danger/50 px-3.5 text-[13px] text-danger disabled:opacity-50">
          Tirar da lista?
        </button>
      ) : (
        <button type="button" onClick={() => setConfirmar(true)} aria-label={`Desfazer a chegada de ${c.nome}`} title="Marcou por engano? Desfazer a chegada"
          className="grid size-11 shrink-0 place-items-center rounded-full text-ink-3 hover:bg-white/5 hover:text-ink">
          <Icon name="x" className="size-4" />
        </button>
      )}
      {semPermissao && <small className="basis-full text-sm text-gold">Quem libera: {c.quemLibera}</small>}
    </li>
  );
}

/** Tela da recepção: marca quem chegou, fecha a lista e acompanha a distribuição. */
export default function RoletaPage() {
  // A recepção usa esta mesma tela, mas Leads e Focos são do admin.
  const ehAdmin = useOutletContext()?.user?.cargo === "admin";
  usePageTitle("Roleta do dia");
  const [painel, setPainel] = useState(null);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [busca, setBusca] = useState("");
  const [ultima, setUltima] = useState(null); // última chegada marcada, para conferir e desfazer
  const campoBusca = useRef(null);

  const atualizar = useCallback(async () => {
    try {
      setPainel(await carregarRoletaHoje());
      setErro("");
    } catch (e) {
      setErro(e.message);
    }
  }, []);

  useEffect(() => {
    atualizar();
    const id = setInterval(atualizar, ATUALIZAR_A_CADA);
    return () => clearInterval(id);
  }, [atualizar]);

  async function executar(acao, mensagem) {
    setOcupado(true);
    setAviso("");
    try {
      const r = await acao();
      setAviso(typeof mensagem === "function" ? mensagem(r) : mensagem ?? "");
      await atualizar();
    } catch (e) {
      setErro(e.message);
    } finally {
      setOcupado(false);
    }
  }

  // São quase 200 corretores até as 09h05: marcou, a busca limpa e o cursor já volta para o próximo nome.
  function chegou(c) {
    setBusca("");
    campoBusca.current?.focus();
    executar(async () => {
      const r = await marcarChegada(c.id);
      setUltima({ id: c.id, nome: c.nome, texto: `nº ${r.ordem}${!r.apto ? ", mas chegou depois das 10h: só recebe se o gerente ou o diretor liberar" : r.reserva ? ", na reserva" : ""}` });
    });
  }
  function desfazer() {
    executar(() => removerChegada(ultima.id), `${ultima.nome} saiu da lista.`);
    setUltima(null);
  }

  const faltam = useMemo(() => {
    const q = norm(busca.trim());
    return (painel?.faltam ?? []).filter((c) => !q || norm(c.nome).includes(q));
  }, [painel, busca]);

  if (!painel) {
    return <div className="grid min-h-[50vh] place-items-center text-ink-2">{erro || "Carregando a roleta…"}</div>;
  }

  const aptos = painel.chegadas.filter((c) => c.apto).length;
  const contagem = (lista) => painel.chegadas.filter((c) => listaDe(c) === lista).length;
  const situacao = painel.horario.situacao;
  // Depois das 09h05 sem ninguém apto a roleta não começa: a tela não pode dizer "fecha às 09h05" nem oferecer o botão.
  const semRoletaHoje = !painel.iniciada && situacao !== "chegada";
  const hojeEmRecife = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Recife" }).format(new Date());
  const diaAberto = painel.dia === hojeEmRecife && situacao !== "fechada";
  const entregues = (r) => (r.distribuidos ? `${r.distribuidos} lead${r.distribuidos > 1 ? "s" : ""} distribuído${r.distribuidos > 1 ? "s" : ""}.` : "Nenhum lead para distribuir agora.");

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1>Roleta do dia</h1>
          <p className="mt-1 text-[15px] text-ink-2">{primeiraMaiuscula(diaPorExtenso(painel.dia))}</p>
        </div>
        <Situacao painel={semRoletaHoje && situacao === "distribuindo" ? { horario: { situacao: "fechada", mensagem: "Lista fechada às 09h05 · ninguém apto hoje" } } : painel} />
      </header>

      {erro && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-[13px] text-danger">{erro}</p>}
      {aviso && <p role="status" className="rounded-xl border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-gold">{aviso}</p>}
      {avisosDaRoleta(painel).map((texto) => (
        <p key={texto} role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-[13px] text-danger">{texto}</p>
      ))}

      {/* Celular: marcar chegada vem primeiro (é o que a recepção faz o tempo todo); encerrar fica depois da lista. */}
      <Card className="order-3 flex flex-wrap items-center justify-between gap-3 lg:order-none">
        {painel.iniciada ? (
          <>
            <p className="text-[14px]">
              <b className="font-semibold text-ok">Roleta em andamento</b>
              <span className="text-ink-2">
                {" "}desde {horaRecife(painel.iniciada.em)}{painel.iniciada.automatica ? " (fechou sozinha às 09h05)" : ""} · {painel.entreguesHoje} lead{painel.entreguesHoje === 1 ? "" : "s"} entregue{painel.entreguesHoje === 1 ? "" : "s"} hoje
              </span>
            </p>
            <Button disabled={ocupado || painel.horario.situacao === "fechada"} onClick={() => executar(distribuirAgora, entregues)}>
              <Icon name="refresh" className="mr-2 size-4" /> Distribuir agora
            </Button>
          </>
        ) : semRoletaHoje ? (
          <p className="text-[14px] text-ink-2">
            <b className="font-semibold text-ink">A roleta não começou hoje.</b>{" "}
            {situacao === "fechada"
              ? painel.horario.mensagem
              : "A lista fechou às 09h05 sem nenhum corretor apto. Leads novos ficam aguardando para o admin distribuir em Leads."}
          </p>
        ) : (
          <>
            <p className="text-[14px] text-ink-2">
              {aptos ? `${aptos} corretor${aptos > 1 ? "es" : ""} apto${aptos > 1 ? "s" : ""} na lista.` : "Ninguém apto na lista ainda."}{" "}
              A lista fecha sozinha às 09h05; se todos já chegaram, pode fechar antes.
            </p>
            <div className="flex flex-col items-end gap-1">
              <Button disabled={ocupado || !aptos} onClick={() => executar(iniciarRoleta, entregues)}>
                Encerrar lista e iniciar roleta
              </Button>
              {!aptos && <span className="text-xs text-ink-3">Marque ao menos 1 corretor que chegou para encerrar.</span>}
            </div>
          </>
        )}
      </Card>

      <div className="order-2 grid gap-6 lg:order-none lg:grid-cols-[1.1fr_1fr] lg:items-start">
        <Card className="rounded-3xl!">
          <h2 className="text-xl font-bold tracking-tight">Quem chegou?</h2>
          <p className="mt-1 text-[15px] text-ink-2">
            {situacao === "chegada" || !diaAberto ? "Toque no corretor assim que ele chegar." : painel.horario.reservaAberta ? "Já passou das 09h05: quem chegar até as 10h entra na reserva." : "Já passou das 10h: quem chegar agora entra na lista, mas só recebe leads se o gerente ou o diretor liberar."}
          </p>
          <label className="relative mt-4 block">
            <Icon name="search" className="pointer-events-none absolute left-5 top-1/2 size-5 -translate-y-1/2 text-ink-3" />
            <input ref={campoBusca} type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Digite o nome" aria-label="Buscar corretor" autoComplete="off"
              onKeyDown={(e) => { if (e.key === "Enter" && busca.trim() && faltam.length === 1 && !ocupado) chegou(faltam[0]); }}
              className="h-16 w-full rounded-2xl border border-line bg-card-2 pl-13 pr-4 text-xl font-semibold text-ink outline-none placeholder:font-normal focus:border-gold scheme-dark" />
          </label>
          {busca.trim() && faltam.length === 1 && <p className="mt-2 text-sm text-ink-2 max-lg:hidden">Enter marca {faltam[0].nome}.</p>}
          {ultima && !busca && (
            <p role="status" className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-ok/10 py-1.5 pl-4 pr-2 text-[15px]">
              <span><b className="font-semibold text-ok">{ultima.nome}</b> é o {ultima.texto}.</span>
              <button type="button" disabled={ocupado} onClick={desfazer} className="min-h-11 shrink-0 px-2 text-ink-2 underline decoration-line underline-offset-4 hover:text-ink">Desfazer</button>
            </p>
          )}
          {faltam.length === 0 ? (
            <p className="mt-4 text-[15px] text-ink-2">{painel.faltam.length ? "Nenhum corretor com esse nome." : "Todos os corretores ativos já estão na lista."}</p>
          ) : (
            <ul className="mt-3 max-h-[30rem] divide-y divide-line-soft overflow-y-auto">
              {faltam.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-2 pr-2">
                  <span className="min-w-0">
                    <span className="block truncate text-base font-semibold">{c.nome}</span>
                    {(c.equipe || c.gerente) && (
                      <span className="block text-sm text-ink-2 sm:truncate">{[c.equipe, c.gerente && `gerente ${c.gerente}`].filter(Boolean).join(", ")}</span>
                    )}
                  </span>
                  <button type="button" disabled={ocupado} onClick={() => chegou(c)}
                    className="h-12 shrink-0 rounded-2xl bg-white px-5 text-[15px] font-bold text-[#0b203b] transition hover:brightness-90 disabled:opacity-50">
                    {situacao === "chegada" ? "Chegou" : painel.horario.reservaAberta ? "Chegou (reserva)" : "Chegou (após 10h)"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="rounded-3xl!">
          <h2 className="text-xl font-bold tracking-tight">Lista de chegada</h2>
          <p className="mb-3 mt-1 text-[15px] text-ink-2">
            {contagem("principal")} na principal, {contagem("reserva")} na reserva{contagem("fora") ? `, ${contagem("fora")} fora da lista` : ""}.
          </p>
          {painel.chegadas.length === 0 ? (
            <p className="py-4 text-[15px] text-ink-2">Ninguém marcado ainda.</p>
          ) : (
            <ol className="max-h-[36rem] divide-y divide-line-soft overflow-y-auto">
              {painel.chegadas.map((c) => (
                <LinhaChegada
                  key={c.corretorId}
                  c={c}
                  ocupado={ocupado}
                  onApto={(apto) => executar(() => definirApto(c.corretorId, apto))}
                  onRemover={() => executar(() => removerChegada(c.corretorId), `${c.nome} saiu da lista.`)}
                />
              ))}
            </ol>
          )}
        </Card>
      </div>

      <Card className="order-4 lg:order-none">
        <CardHeader
          title={`Leads aguardando corretor (${painel.aguardando.length})`}
          description={painel.aguardando.length ? motivoAguardando(painel) : semRoletaHoje ? "Nenhum lead parado. Sem roleta hoje: lead novo do site espera o admin distribuir em Leads." : "Nenhum lead parado. Quem chega pelo site entra na roleta na hora."}
          action={ehAdmin ? <Link to="/admin/leads" className="inline-flex min-h-11 items-center text-[13px] text-gold hover:underline">Abrir Leads</Link> : null}
        />
        {painel.aguardando.length > 0 && (
          <ul className="divide-y divide-line-soft">
            {painel.aguardando.map((l) => (
              <li key={l.id} className={cn("flex items-center justify-between gap-3 py-2.5", parado(l) && "-mx-2 rounded-xl bg-danger/10 px-2")}>
                <span className="min-w-0">
                  <b className="block truncate text-[14px] font-medium">{l.nome}</b>
                  <small className="block truncate text-[13px] text-ink-3">{l.empreendimento?.nome ?? SEGMENTOS[l.segmento] ?? "Sem empreendimento"} · {l.origem ?? "site"}</small>
                </span>
                <span className={cn("shrink-0 text-[13px]", parado(l) ? "font-semibold text-danger" : "text-ink-2")}>
                  {parado(l) ? `parado ${tempoDesde(naRoletaDesde(l))}` : tempoDesde(naRoletaDesde(l))}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <details className="order-5 text-[15px] text-ink-2 lg:order-none">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-ink hover:text-gold">Como a roleta distribui os leads</summary>
        <ul className="max-w-3xl list-disc space-y-2 pl-5">
          <li>Até 09h05, o corretor entra na lista principal. Das 09h05 às 10h, na reserva. Depois das 10h, só recebe quem o gerente ou o diretor liberar.</li>
          <li>O lead vai para o próximo apto da lista com foco no empreendimento; no fim da lista, recomeça do topo.</li>
          <li>Quem ainda não escolheu o empreendimento vai para corretores com foco em algum do segmento que procura.</li>
          <li>A reserva recebe os leads de um empreendimento quando todos da lista principal com foco nele tiverem recebido 2 leads no dia, ou quando nenhum tiver esse foco.</li>
          <li>Os focos são definidos pelos gerentes{ehAdmin ? <> em <Link to="/admin/focos" className="text-gold underline underline-offset-4">Focos dos corretores</Link></> : null}.</li>
        </ul>
      </details>
    </div>
  );
}
