import { useCallback, useEffect, useMemo, useState } from "react";
import { Avatar, CAMPO, Campo, Folha, Selo, Vazio, dataCurta } from "@/components/admin/equipe/ui";
import { Icon } from "@/components/ui/Icon";
import { useFichaAberta } from "@/hooks/useFichaAberta";
import { usePageTitle } from "@/hooks/usePageTitle";
import {
  AREAS, NOME_DA_AREA, STATUS_CANDIDATURA, UNIDADES,
  apagarCandidatura, atualizarCandidatura, atualizarVaga, criarVaga, linkDoCurriculo,
  listarCandidaturas, listarVagas, whatsappDoCandidato,
} from "@/services/trabalheConosco";

const fone = (t = "") => (t.length === 11 ? `(${t.slice(0, 2)}) ${t.slice(2, 7)}-${t.slice(7)}` : t);

const funcaoDe = (c) => `${NOME_DA_AREA[c.area] ?? c.area}${c.unidade ? ` em ${c.unidade}` : ""}`;

function FichaDoCandidato({ c, onAtualizada, onApagada, onVoltar }) {
  const [notas, setNotas] = useState(c.notas ?? "");
  const [salvando, setSalvando] = useState(false);
  const [confirmarApagar, setConfirmarApagar] = useState(false);
  const [erro, setErro] = useState("");

  async function salvar(mudancas) {
    setSalvando(true);
    setErro("");
    try {
      onAtualizada(await atualizarCandidatura(c.id, mudancas));
    } catch (e) {
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  }

  async function abrirCurriculo() {
    // Abre a aba antes do await para o navegador não bloquear como pop-up.
    const aba = window.open("", "_blank");
    try {
      const url = await linkDoCurriculo(c.id);
      if (aba) aba.location.href = url;
      else window.location.href = url;
    } catch (e) {
      aba?.close();
      setErro(e.message);
    }
  }

  async function apagar() {
    setSalvando(true);
    try {
      await apagarCandidatura(c.id);
      onApagada(c.id);
    } catch (e) {
      setErro(e.message);
      setSalvando(false);
    }
  }

  const aprovadoCorretor = c.status === "aprovado" && c.area === "corretor";

  return (
    <article aria-label={`Ficha de ${c.nome}`} className="rounded-3xl bg-card p-5 sm:p-7">
      <button type="button" onClick={onVoltar} className="-ml-2 mb-2 inline-flex min-h-11 items-center gap-1.5 px-2 text-[15px] text-ink-2 hover:text-ink lg:hidden">
        <Icon name="chevronLeft" className="size-4" /> Candidaturas
      </button>
      <h2 className="text-2xl font-bold tracking-tight">{c.nome}</h2>
      <p className="mt-1 text-[15px] text-ink-2">{c.vaga?.titulo ? `Vaga: ${c.vaga.titulo}` : `${funcaoDe(c)}, banco de talentos`}</p>
      <p className="text-[15px] text-ink-2">Enviou em {dataCurta(c.criado_em)}{c.reenvios > 0 ? ` e reenviou ${c.reenvios === 1 ? "1 vez" : `${c.reenvios} vezes`}` : ""}</p>

      <div className="mt-5 flex flex-wrap gap-2">
        <a href={whatsappDoCandidato(c)} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-5 text-[15px] font-bold text-[#06210f] transition hover:brightness-110 max-sm:flex-1">
          <Icon name="messageCircle" className="size-5" /> WhatsApp
        </a>
        {c.temCurriculo && (
          <button type="button" onClick={abrirCurriculo} className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-white px-5 text-[15px] font-bold text-[#0b203b] transition hover:brightness-110 max-sm:flex-1">
            <Icon name="book" className="size-5" /> Currículo
          </button>
        )}
      </div>
      <dl className="mt-5 grid gap-x-6 gap-y-3 text-[15px] sm:grid-cols-2">
        <div><dt className="text-sm text-ink-2">Telefone</dt><dd className="select-all tabular-nums">{fone(c.telefone)}</dd></div>
        <div className="min-w-0"><dt className="text-sm text-ink-2">E-mail</dt><dd className="truncate"><a href={`mailto:${c.email}`} className="hover:text-gold">{c.email}</a></dd></div>
        {c.creci && <div><dt className="text-sm text-ink-2">CRECI</dt><dd>{c.creci}</dd></div>}
        {c.linkedin && <div className="min-w-0"><dt className="text-sm text-ink-2">LinkedIn</dt><dd className="truncate"><a href={c.linkedin} target="_blank" rel="noreferrer" className="text-gold hover:underline">{c.linkedin.replace(/^https:\/\/(www\.)?/, "")}</a></dd></div>}
      </dl>
      {c.mensagem && <p className="mt-5 whitespace-pre-line rounded-2xl bg-card-2 p-4 text-[15px] leading-relaxed text-ink-2">{c.mensagem}</p>}

      <div className="mt-6" role="group" aria-label="Etapa">
        <p className="text-sm text-ink-2">Etapa</p>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {STATUS_CANDIDATURA.map(([v, rotulo]) => (
            <button key={v} type="button" disabled={salvando} aria-pressed={c.status === v} onClick={() => c.status !== v && salvar({ status: v })}
              className={`h-11 rounded-xl border px-4 text-sm font-medium transition-colors ${c.status === v ? "border-gold bg-gold/15 text-gold" : "border-line text-ink-2 hover:text-ink"}`}>{rotulo}</button>
          ))}
        </div>
      </div>
      {aprovadoCorretor && (
        <p className="mt-3 rounded-2xl bg-ok/10 px-4 py-3 text-[15px] text-ok">
          O WhatsApp já leva o link de cadastro. Depois de se cadastrar, a pessoa aparece em Equipe, na aba Aprovações.
        </p>
      )}

      <div className="mt-6 space-y-3">
        <Campo rotulo="Anotações do RH (só a equipe vê)">
          <textarea value={notas} onChange={(e) => setNotas(e.target.value)} maxLength={3000} rows={3}
            className="w-full resize-none rounded-xl border border-line bg-card-2 p-3 text-base text-ink outline-none focus:border-gold sm:text-[15px]" />
        </Campo>
        {notas !== (c.notas ?? "") && (
          <button type="button" disabled={salvando} onClick={() => salvar({ notas })}
            className="h-11 rounded-xl bg-gold-gradient px-5 text-sm font-semibold text-[#1a1408] transition hover:brightness-110 disabled:opacity-50">
            Salvar anotação
          </button>
        )}
      </div>
      <div className="mt-5 border-t border-line pt-3">
        {confirmarApagar ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-auto text-[15px] text-ink-2">Apagar dados e currículo?</span>
            <button type="button" disabled={salvando} onClick={apagar} className="h-11 rounded-xl border border-danger/50 px-4 text-sm text-danger hover:bg-danger/10">Apagar</button>
            <button type="button" onClick={() => setConfirmarApagar(false)} className="h-11 rounded-xl border border-line px-4 text-sm text-ink-2">Cancelar</button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmarApagar(true)} className="min-h-11 text-sm text-ink-3 hover:text-danger">
            Apagar a pedido da pessoa (LGPD)
          </button>
        )}
      </div>
      {erro && <p role="alert" className="mt-2 text-[15px] text-danger">{erro}</p>}
    </article>
  );
}

function LinhaCandidato({ c, ativo, onAbrir }) {
  return (
    <li className={`relative rounded-2xl transition-colors hover:bg-card ${ativo ? "lg:bg-card" : ""}`}>
      {ativo && <span className="absolute inset-y-3 left-0 w-[3px] rounded-full bg-gold max-lg:hidden" aria-hidden="true" />}
      <button type="button" onClick={() => onAbrir(c)} aria-current={ativo ? "true" : undefined} className="flex w-full items-center gap-3.5 rounded-2xl p-2.5 text-left">
        <Avatar nome={c.nome} />
        <span className="min-w-0 flex-1">
          <b className="block truncate text-base font-semibold">{c.nome}</b>
          <span className="block truncate text-sm text-ink-2">{c.vaga?.titulo ?? funcaoDe(c)}</span>
          <span className="block truncate text-sm text-ink-3">{c.vaga ? "" : "Banco de talentos, "}{dataCurta(c.criado_em)}</span>
        </span>
      </button>
    </li>
  );
}

function Candidaturas({ vagas }) {
  const [lista, setLista] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [status, setStatus] = useState("");
  const [filtros, setFiltros] = useState({ vagaId: "", area: "", unidade: "" });
  const [busca, setBusca] = useState("");

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    listarCandidaturas(filtros)
      .then((l) => ativo && setLista(l))
      .catch((e) => ativo && setErro(e.message))
      .finally(() => ativo && setCarregando(false));
    return () => { ativo = false; };
  }, [filtros]);

  const contagem = useMemo(() => Object.fromEntries(STATUS_CANDIDATURA.map(([v]) => [v, lista.filter((c) => c.status === v).length])), [lista]);
  const visiveis = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return lista.filter((c) => (!status || c.status === status) && (!q || `${c.nome} ${c.email} ${c.telefone}`.toLowerCase().includes(q)));
  }, [lista, status, busca]);

  const grupos = useMemo(() => STATUS_CANDIDATURA.map(([v, rotulo]) => [v, rotulo, visiveis.filter((c) => c.status === v)]).filter(([, , itens]) => itens.length), [visiveis]);
  const { ativo, noCelular, abrir, fechar } = useFichaAberta(grupos.flatMap(([, , itens]) => itens), "candidato");

  const atualizar = useCallback((nova) => setLista((l) => l.map((c) => (c.id === nova.id ? { ...c, ...nova } : c))), []);
  const remover = useCallback((id) => setLista((l) => l.filter((c) => c.id !== id)), []);
  const setFiltro = (campo) => (e) => setFiltros((s) => ({ ...s, [campo]: e.target.value }));
  // Sem candidatura nenhuma (e sem filtro aplicado), abas e filtros zerados só ocupam espaço.
  const semNenhuma = !carregando && !erro && lista.length === 0 && !filtros.vagaId && !filtros.area && !filtros.unidade;

  return (
    <div className="space-y-4">
      {!semNenhuma && (<>
      <div className={`flex gap-2 overflow-x-auto pb-1 ${noCelular ? "max-lg:hidden" : ""}`} role="tablist" aria-label="Status">
        {[["", "Todas", lista.length], ...STATUS_CANDIDATURA.map(([v, r]) => [v, r, contagem[v]])].map(([v, rotulo, n]) => (
          <button key={v || "todas"} type="button" role="tab" aria-selected={status === v} onClick={() => setStatus(v)}
            className={`flex h-11 shrink-0 items-center gap-2 rounded-xl border px-3.5 text-[13px] transition-colors ${status === v ? "border-gold bg-gold/15 text-gold" : "border-line text-ink-2 hover:text-ink"}`}>
            {rotulo}
            <span className={`rounded-full px-2 py-0.5 text-xs ${v === "novo" && n > 0 ? "bg-gold text-[#1a1408]" : "bg-white/10"}`}>{n}</span>
          </button>
        ))}
      </div>

      <div className={`grid gap-2 sm:grid-cols-2 xl:grid-cols-4 ${noCelular ? "max-lg:hidden" : ""}`}>
        <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Nome, e-mail ou telefone" aria-label="Buscar candidatura" className={`${CAMPO} border-line focus:border-gold`} />
        <select value={filtros.vagaId} onChange={setFiltro("vagaId")} aria-label="Vaga" className={`${CAMPO} border-line focus:border-gold`}>
          <option value="">Todas as vagas</option>
          <option value="banco">Banco de talentos</option>
          {vagas.map((v) => <option key={v.id} value={v.id}>{v.titulo}{v.aberta ? "" : " (fechada)"}</option>)}
        </select>
        <select value={filtros.area} onChange={setFiltro("area")} aria-label="Área" className={`${CAMPO} border-line focus:border-gold`}>
          <option value="">Todas as áreas</option>
          {AREAS.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
        </select>
        <select value={filtros.unidade} onChange={setFiltro("unidade")} aria-label="Unidade" className={`${CAMPO} border-line focus:border-gold`}>
          <option value="">Todas as unidades</option>
          {UNIDADES.map((u) => <option key={u} value={u}>{u}</option>)}
        </select>
      </div>
      </>)}

      {erro && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">{erro}</p>}
      {carregando ? (
        <div className="grid gap-3 lg:grid-cols-2" aria-busy="true">{[0, 1, 2, 3].map((i) => <div key={i} className="h-36 animate-pulse rounded-2xl bg-card" />)}</div>
      ) : !ativo ? (
        <Vazio>
          {lista.length ? "Nenhuma candidatura com esses filtros." : (
            <>
              Nenhuma candidatura ainda. Elas chegam pela página{" "}
              <a href="/trabalhe-conosco" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-gold hover:underline">Trabalhe conosco</a> do site.
            </>
          )}
        </Vazio>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,23rem)_minmax(0,1fr)]">
          <div className={`space-y-6 ${noCelular ? "max-lg:hidden" : ""}`}>
            {grupos.map(([v, rotulo, itens]) => (
              <section key={v} aria-label={rotulo}>
                <h2 className="mb-1 flex items-baseline gap-2 px-2.5 text-base font-bold">{rotulo} <span className="text-sm font-medium text-ink-3">{itens.length}</span></h2>
                <ul>{itens.map((c) => <LinhaCandidato key={c.id} c={c} ativo={c.id === ativo.id} onAbrir={abrir} />)}</ul>
              </section>
            ))}
          </div>
          <div className={`lg:sticky lg:top-24 lg:self-start ${noCelular ? "" : "max-lg:hidden"}`}>
            <FichaDoCandidato key={ativo.id} c={ativo} onAtualizada={atualizar} onApagada={remover} onVoltar={fechar} />
          </div>
        </div>
      )}
    </div>
  );
}

const VINCULOS = [["autonomo", "Autônomo"], ["clt", "CLT"], ["estagio", "Estágio"]];
const NOME_DO_VINCULO = Object.fromEntries(VINCULOS);
const hojeIso = () => new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
const dataLonga = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });

/** Como a vaga aparece no Trabalhe conosco (para o RH conferir antes de abrir). */
function PreviaVaga({ f }) {
  const detalhes = [NOME_DA_AREA[f.area], f.unidade || "Qualquer unidade", f.vinculo && NOME_DO_VINCULO[f.vinculo], f.quantidade && `${f.quantidade} ${Number(f.quantidade) === 1 ? "vaga" : "vagas"}`].filter(Boolean);
  return (
    <div className="space-y-2 rounded-xl border border-dashed border-gold/40 bg-page p-4">
      <p className="text-xs font-semibold text-gold">Prévia no site</p>
      <p className="font-semibold">{f.titulo || "Título da vaga"}</p>
      <p className="text-[13px] text-ink-2">{detalhes.join(", ")}</p>
      {f.descricao && <p className="whitespace-pre-line text-[13px] text-ink-2">{f.descricao}</p>}
      {f.requisitos && <p className="whitespace-pre-line text-[13px] text-ink-2"><b className="text-ink">Requisitos:</b> {f.requisitos}</p>}
      {f.prazo && <p className="text-xs text-ink-3">Candidaturas até {dataLonga(f.prazo)}</p>}
    </div>
  );
}

function ModalVaga({ vaga, onClose, onSalva }) {
  const [f, setF] = useState({
    titulo: vaga?.titulo ?? "", area: vaga?.area ?? "corretor", unidade: vaga?.unidade ?? "", descricao: vaga?.descricao ?? "",
    requisitos: vaga?.requisitos ?? "", vinculo: vaga?.vinculo ?? "", prazo: vaga?.prazo ?? "", quantidade: vaga?.quantidade ?? "",
  });
  const [previa, setPrevia] = useState(false);
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState("");
  const [enviando, setEnviando] = useState(false);
  const set = (c) => (e) => setF((s) => ({ ...s, [c]: e.target.value }));

  // Vaga nova: "Salvar fechada" guarda sem publicar; "Abrir agora" já aparece no site.
  async function enviar(e, aberta = true) {
    e.preventDefault();
    setEnviando(true);
    setErros({});
    setErroGeral("");
    const dados = { ...f, quantidade: f.quantidade === "" ? null : Number(f.quantidade), ...(vaga ? {} : { aberta }) };
    try {
      onSalva(vaga ? await atualizarVaga(vaga.id, dados) : await criarVaga(dados));
    } catch (err) {
      setErros(err.fieldErrors ?? {});
      setErroGeral(err.message);
    } finally {
      setEnviando(false);
    }
  }
  const borda = (c) => (erros[c] ? "border-danger" : "border-line focus:border-gold");
  return (
    <Folha titulo={vaga ? "Editar vaga" : "Nova vaga"} onClose={onClose} largo>
      <form onSubmit={enviar} noValidate className="space-y-3.5">
        <Campo rotulo="Título" erro={erros.titulo}><input value={f.titulo} onChange={set("titulo")} maxLength={120} placeholder="Ex.: Corretor(a) de imóveis em Paulista" className={`${CAMPO} ${borda("titulo")}`} /></Campo>
        {/* Um campo por linha: lado a lado, o PC cortava "Corretor(a) de imó". */}
        <div className="grid gap-3.5">
          <Campo rotulo="Área" erro={erros.area}>
            <select value={f.area} onChange={set("area")} className={`${CAMPO} ${borda("area")}`}>
              {AREAS.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
            </select>
          </Campo>
          <Campo rotulo="Unidade" erro={erros.unidade}>
            <select value={f.unidade} onChange={set("unidade")} className={`${CAMPO} ${borda("unidade")}`}>
              <option value="">Qualquer unidade</option>
              {UNIDADES.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </Campo>
        </div>
        <Campo rotulo="Descrição (aparece no site)" erro={erros.descricao}>
          <textarea value={f.descricao} onChange={set("descricao")} maxLength={2000} rows={4}
            className={`w-full resize-none rounded-xl border bg-card-2 p-3 text-base text-ink outline-none sm:text-sm ${borda("descricao")}`} />
        </Campo>
        <Campo rotulo="Requisitos (opcional)" erro={erros.requisitos}>
          <textarea value={f.requisitos} onChange={set("requisitos")} maxLength={2000} rows={3} placeholder="Ex.: CRECI ativo, carro próprio, disponibilidade aos sábados"
            className={`w-full resize-none rounded-xl border bg-card-2 p-3 text-base text-ink outline-none sm:text-sm ${borda("requisitos")}`} />
        </Campo>
        <div className="grid gap-3.5 sm:grid-cols-3">
          <Campo rotulo="Vínculo" erro={erros.vinculo}>
            <select value={f.vinculo} onChange={set("vinculo")} className={`${CAMPO} ${borda("vinculo")}`}>
              <option value="">Não informar</option>
              {VINCULOS.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
            </select>
          </Campo>
          <Campo rotulo="Inscrições até" erro={erros.prazo}>
            <input type="date" value={f.prazo ?? ""} min={hojeIso()} onChange={set("prazo")} className={`${CAMPO} ${borda("prazo")} scheme-dark`} />
          </Campo>
          <Campo rotulo="Nº de vagas" erro={erros.quantidade}>
            <input type="number" inputMode="numeric" min={1} max={99} value={f.quantidade ?? ""} onChange={set("quantidade")} className={`${CAMPO} ${borda("quantidade")}`} />
          </Campo>
        </div>
        <button type="button" onClick={() => setPrevia((v) => !v)} aria-expanded={previa} className="inline-flex min-h-11 items-center gap-2 text-[13px] text-gold hover:underline">
          <Icon name="eye" className="size-4" /> {previa ? "Esconder prévia" : "Ver como fica no site"}
        </button>
        {previa && <PreviaVaga f={f} />}
        {erroGeral && !Object.keys(erros).length && <p role="alert" className="text-xs text-danger">{erroGeral}</p>}
        {vaga ? (
          <button type="submit" disabled={enviando} className="h-12 w-full rounded-xl bg-gold-gradient text-sm font-semibold text-[#1a1408] transition hover:brightness-110 disabled:opacity-60">
            {enviando ? "Salvando..." : "Salvar vaga"}
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={enviando} onClick={(e) => enviar(e, false)} className="h-12 rounded-xl border border-line text-sm text-ink-2 transition-colors hover:border-gold hover:text-ink disabled:opacity-60">
              Salvar fechada
            </button>
            <button type="submit" disabled={enviando} className="h-12 rounded-xl bg-gold-gradient text-sm font-semibold text-[#1a1408] transition hover:brightness-110 disabled:opacity-60">
              {enviando ? "Salvando..." : "Abrir agora"}
            </button>
          </div>
        )}
      </form>
    </Folha>
  );
}

function Vagas({ vagas, setVagas }) {
  const [modal, setModal] = useState(null);
  const [erro, setErro] = useState("");

  async function alternar(v) {
    setErro("");
    try {
      const nova = await atualizarVaga(v.id, { aberta: !v.aberta });
      setVagas((l) => l.map((x) => (x.id === nova.id ? nova : x)));
    } catch (e) {
      setErro(e.message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button type="button" onClick={() => setModal({})} className="inline-flex h-11 items-center gap-2 rounded-xl bg-gold-gradient px-5 text-sm font-semibold text-[#1a1408] transition hover:brightness-110">
          <Icon name="userPlus" className="size-4.5" /> Nova vaga
        </button>
      </div>
      {erro && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">{erro}</p>}
      {vagas.length === 0 ? (
        <Vazio>
          Nenhuma vaga criada. Por enquanto o site recebe tudo pelo banco de talentos.{" "}
          <button type="button" onClick={() => setModal({})} className="inline-flex min-h-11 items-center text-gold hover:underline">Criar a primeira vaga</button>
        </Vazio>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {vagas.map((v) => (
            <li key={v.id} className="rounded-3xl bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-lg font-bold leading-snug">{v.titulo}</h2>
                  <p className="mt-0.5 text-sm text-ink-2">
                    {[NOME_DA_AREA[v.area], v.unidade, NOME_DO_VINCULO[v.vinculo], v.prazo && `inscrições até ${dataLonga(v.prazo)}`].filter(Boolean).join(", ")}
                  </p>
                </div>
                <Selo tom={v.aberta ? "ok" : "neutro"}>{v.aberta ? "Aberta" : "Fechada"}</Selo>
              </div>
              {v.descricao && <p className="mt-2 line-clamp-3 whitespace-pre-line text-[15px] text-ink-2">{v.descricao}</p>}
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => setModal({ vaga: v })} className="h-11 rounded-xl border border-line px-4 text-[13px] text-ink-2 transition-colors hover:border-gold hover:text-ink">Editar</button>
                <button type="button" onClick={() => alternar(v)}
                  className={`h-11 rounded-xl border px-4 text-[13px] transition-colors ${v.aberta ? "border-line text-ink-2 hover:border-danger/50 hover:text-danger" : "border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/10"}`}>
                  {v.aberta ? "Fechar vaga" : "Reabrir"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {modal && (
        <ModalVaga vaga={modal.vaga} onClose={() => setModal(null)}
          onSalva={(v) => { setVagas((l) => (l.some((x) => x.id === v.id) ? l.map((x) => (x.id === v.id ? v : x)) : [v, ...l])); setModal(null); }} />
      )}
    </div>
  );
}

/** Painel do RH. Na área do RH cada aba é uma página do menu; no admin, as abas ficam aqui. */
export default function RhPage({ aba: abaInicial = "candidaturas", comAbas = false }) {
  usePageTitle(abaInicial === "vagas" ? "Vagas" : "Candidaturas");
  const [aba, setAba] = useState(abaInicial);
  const [vagas, setVagas] = useState([]);
  useEffect(() => setAba(abaInicial), [abaInicial]);
  useEffect(() => {
    listarVagas().then(setVagas).catch(() => setVagas([]));
  }, []);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div className="animate-fade-up">
        <h1>{aba === "vagas" ? "Vagas" : "Candidaturas"}</h1>
        <p className="mt-1 max-w-2xl text-[15px] text-ink-2">
          {aba === "vagas" ? "Vaga aberta aparece no site. Sem vaga, a candidatura vai para o banco de talentos." : "Quem se candidatou pelo site. Escolha a pessoa para ver o currículo, mudar a etapa e anotar."}
        </p>
      </div>
      {comAbas && (
        <div className="flex gap-2" role="tablist">
          {[["candidaturas", "Candidaturas"], ["vagas", "Vagas"]].map(([id, rotulo]) => (
            <button key={id} type="button" role="tab" aria-selected={aba === id} onClick={() => setAba(id)}
              className={`h-11 rounded-xl border px-4 text-sm transition-colors ${aba === id ? "border-gold bg-gold/15 text-gold" : "border-line text-ink-2 hover:text-ink"}`}>
              {rotulo}
            </button>
          ))}
        </div>
      )}
      <div key={aba} className="animate-fade-in">
        {aba === "vagas" ? <Vagas vagas={vagas} setVagas={setVagas} /> : <Candidaturas vagas={vagas} />}
      </div>
    </div>
  );
}
