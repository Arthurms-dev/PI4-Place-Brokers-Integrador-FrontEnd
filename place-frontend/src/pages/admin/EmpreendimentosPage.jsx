import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import EmpreendimentoForm from "@/components/admin/empreendimentos/EmpreendimentoForm";
import PendenciasDrivePanel from "@/components/admin/empreendimentos/PendenciasDrivePanel";
import { listarDocumentosAdmin } from "@/services/documentosComerciaisAdmin";
import { CAMPO, Vazio } from "@/components/admin/equipe/ui";
import { BarraDeFiltros } from "@/components/ui/BarraDeFiltros";
import { usePageTitle } from "@/hooks/usePageTitle";
import { listarConstrutoras } from "@/services/construtoras";
import {
  STATUS,
  atualizarEmpreendimento,
  formatarFaixa,
  listarEmpreendimentos,
} from "@/services/empreendimentos";

const brl = (valor) =>
  Number(valor).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  });

function quartosParaExibicao(empreendimento) {
  const quartosGerais = formatarFaixa(
    empreendimento.quartos_min,
    empreendimento.quartos_max,
    "quarto",
    "quartos"
  );

  if (quartosGerais) return quartosGerais;

  const plantas = Array.isArray(empreendimento.tipologias)
    ? empreendimento.tipologias
    : [];

  const quartosDasPlantas = plantas
    .map((planta) => planta?.quartos)
    .filter((valor) => valor != null && valor !== "")
    .map(Number)
    .filter((valor) => Number.isInteger(valor) && valor >= 0);

  if (!quartosDasPlantas.length) return "";

  return `Plantas cadastradas: ${formatarFaixa(
    Math.min(...quartosDasPlantas),
    Math.max(...quartosDasPlantas),
    "quarto",
    "quartos"
  )}`;
}

// Interruptor com cara de interruptor (antes parecia um selo e um toque tirava o imóvel do site).
function Chave({ ativo, rotulo, onClick, ocupado }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ativo}
      disabled={ocupado}
      onClick={onClick}
      className="flex h-11 flex-1 items-center justify-between gap-2.5 whitespace-nowrap rounded-xl px-2 text-[15px] text-ink-2 transition-colors hover:text-ink sm:flex-none disabled:opacity-50"
    >
      <span className="truncate">{rotulo}</span>
      <span aria-hidden="true" className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${ativo ? "bg-ok/80" : "bg-white/15"}`}>
        <span className={`absolute top-0.5 size-5 rounded-full bg-white transition-all ${ativo ? "left-[18px]" : "left-0.5"}`} />
      </span>
    </button>
  );
}

const CONFIRMAR_DESLIGAR = {
  publicado: { pergunta: "Tirar do site?", detalhe: "Some da home e do catálogo público na hora.", botao: "Tirar do site" },
  disponivel: { pergunta: "Marcar como esgotado?", detalhe: "Continua no site, mas aparece como indisponível.", botao: "Marcar esgotado" },
};

function documentoVigente(doc, tipo) {
  const hoje = new Date().toISOString().slice(0, 10);
  return doc.tipo === tipo && doc.status === "aprovado" &&
    (!doc.validade_ate || doc.validade_ate >= hoje) && !!doc.driveUrl;
}

function Linha({ e, onEditar, onMudar, docsComerciais }) {
  const [ocupado, setOcupado] = useState(false);
  const [confirmando, setConfirmando] = useState(null);

  async function alternar(campo) {
    // Desligar pede confirmação; ligar é direto.
    if (e[campo] && confirmando !== campo) {
      setConfirmando(campo);
      return;
    }
    setConfirmando(null);
    setOcupado(true);
    try {
      await onMudar(e.id, { [campo]: !e[campo] });
    } catch {
    } finally {
      setOcupado(false);
    }
  }

  const plantas = Array.isArray(e.tipologias) ? e.tipologias : [];
  const book = e.tem_book || (Array.isArray(docsComerciais) && docsComerciais.some((doc) => documentoVigente(doc, "book")));
  const tabela = e.tem_tabela || (Array.isArray(docsComerciais) && docsComerciais.some((doc) => documentoVigente(doc, "tabela")));
  const quartos = quartosParaExibicao(e);
  const vagas = formatarFaixa(e.vagas_min, e.vagas_max, "vaga", "vagas");
  const caracteristicas = [
    e.preco_min != null ? `A partir de ${brl(e.preco_min)}` : null,
    quartos,
    vagas,
  ]
    .filter(Boolean)
    .join(", ");
  // Só o que falta ganha destaque; documento ainda sendo consultado não conta como falta.
  const consultando = docsComerciais === undefined || docsComerciais === null;
  const falta = [
    !book && !consultando && "book",
    !tabela && !consultando && "tabela",
    !e.capa_url && "foto de capa",
    e.latitude == null && "localização no mapa",
  ].filter(Boolean);

  return (
    <li className="flex flex-wrap items-center gap-x-5 gap-y-3 py-4">
      <div className="flex min-w-0 flex-1 basis-80 items-center gap-4">
        {e.capa_url ? (
          <img src={e.capa_url} alt="" loading="lazy" decoding="async" className="h-20 w-24 shrink-0 rounded-xl object-cover sm:w-28" />
        ) : (
          <div className="grid h-20 w-24 shrink-0 place-items-center rounded-xl bg-card text-ink-3 sm:w-28"><Icon name="building" className="size-7" /></div>
        )}
        <div className="min-w-0">
          <h2 className="truncate text-base font-bold">{e.nome}</h2>
          <p className="truncate text-[15px] text-ink-2">{STATUS[e.status]?.label ?? e.status}, {e.bairro}, {e.cidade}</p>
          <p className="truncate text-[15px] text-ink-2">{caracteristicas || (plantas.length > 0 ? `${plantas.length} ${plantas.length === 1 ? "planta" : "plantas"}` : "Sem características preenchidas")}</p>
          {falta.length > 0 && <p className="text-[15px] text-gold">Falta {falta.join(", ").replace(/, ([^,]*)$/, " e $1")}</p>}
        </div>
      </div>
        {confirmando && (
          <div role="alertdialog" aria-label={CONFIRMAR_DESLIGAR[confirmando].pergunta} className="order-last w-full space-y-3 rounded-2xl bg-danger/10 p-4">
            <p className="text-[15px]"><b className="text-ink">{CONFIRMAR_DESLIGAR[confirmando].pergunta}</b> <span className="text-ink-2">{CONFIRMAR_DESLIGAR[confirmando].detalhe}</span></p>
            <div className="grid max-w-md grid-cols-2 gap-2">
              <button type="button" onClick={() => setConfirmando(null)} className="h-11 rounded-xl border border-line text-[15px] text-ink-2">Cancelar</button>
              <button type="button" disabled={ocupado} onClick={() => alternar(confirmando)} className="h-11 rounded-xl bg-danger text-[15px] font-semibold text-white disabled:opacity-60">
                {CONFIRMAR_DESLIGAR[confirmando].botao}
              </button>
            </div>
          </div>
        )}
      <div className="flex gap-2 max-sm:w-full">
        <Chave ativo={e.publicado} rotulo="No site" ocupado={ocupado} onClick={() => alternar("publicado")} />
        <Chave ativo={e.disponivel} rotulo="À venda" ocupado={ocupado} onClick={() => alternar("disponivel")} />
        <button type="button" onClick={() => onEditar(e)} className="h-11 rounded-xl border border-line px-4 text-[15px] text-ink-2 transition-colors hover:text-ink">Editar</button>
      </div>
    </li>
  );
}

const POR_PAGINA = 20;

export default function EmpreendimentosPage() {
  const [limite, setLimite] = useState(POR_PAGINA);
  usePageTitle("Empreendimentos");
  const [lista, setLista] = useState([]);
  const [docsPorEmp, setDocsPorEmp] = useState({});
  const [construtoras, setConstrutoras] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState("");
  const [publicacao, setPublicacao] = useState("");
  useEffect(() => setLimite(POR_PAGINA), [busca, status, publicacao]);
  const [form, setForm] = useState(null);

  useEffect(() => {
    let ativo = true;
    Promise.all([
      listarEmpreendimentos(),
      listarConstrutoras().catch(() => []),
    ])
      .then(([empreendimentos, listaConstrutoras]) => {
        if (ativo) {
          setLista(empreendimentos);
          setConstrutoras(listaConstrutoras);
        }
      })
      .catch((err) => {
        if (ativo) setErro(err.message);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    if (lista.length === 0) return;
    let ativo = true;
    // Consulta separada, pois os indicadores antigos só cobrem book_url/tabela_url.
    Promise.all(lista.map(async (emp) => {
      try { return [String(emp.id), await listarDocumentosAdmin(emp.id)]; }
      catch { return [String(emp.id), null]; }
    })).then((pares) => { if (ativo) setDocsPorEmp((atual) => ({ ...atual, ...Object.fromEntries(pares) })); });
    return () => { ativo = false; };
  }, [lista.length]);

  const mudar = useCallback(async (id, mudancas) => {
    setErro("");
    try {
      const atualizado = await atualizarEmpreendimento(id, mudancas);
      setLista((atual) =>
        atual.map((item) =>
          item.id === id ? { ...item, ...atualizado } : item
        )
      );
    } catch (err) {
      setErro(err.message);
      throw err;
    }
  }, []);

  const visiveis = useMemo(() => {
    const consulta = busca.trim().toLowerCase();
    return lista.filter(
      (item) =>
        (!status || item.status === status) &&
        (!publicacao ||
          (publicacao === "publicado" ? item.publicado : !item.publicado)) &&
        (!consulta ||
          `${item.nome} ${item.cidade} ${item.bairro}`
            .toLowerCase()
            .includes(consulta))
    );
  }, [lista, busca, status, publicacao]);

  const total = lista.length;
  const publicados = lista.filter((item) => item.publicado).length;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1>Empreendimentos</h1>
          <p className="mt-1 max-w-2xl text-[15px] text-ink-2">
            {total} cadastrados, {publicados} no site.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setForm({})}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-gold-gradient px-5 text-sm font-semibold text-[#1a1408] transition hover:brightness-110"
        >
          Novo empreendimento
        </button>
      </div>

      {erro && (
        <p
          role="alert"
          className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {erro}
        </p>
      )}

      <PendenciasDrivePanel
        onAbrirEmpreendimento={(id) => {
          const empreendimento = lista.find((item) => String(item.id) === String(id));
          if (empreendimento) setForm({ emp: empreendimento });
        }}
      />

      <BarraDeFiltros busca={busca} onBusca={setBusca} placeholder="Nome, cidade ou bairro" ativos={[status, publicacao].filter(Boolean).length}>
        <select
          value={status}
          onChange={(evento) => setStatus(evento.target.value)}
          aria-label="Fase"
          className={`${CAMPO} border-line`}
        >
          <option value="">Todas as fases</option>
          {Object.entries(STATUS).map(([chave, valor]) => (
            <option key={chave} value={chave}>
              {valor.label}
            </option>
          ))}
        </select>
        <select
          value={publicacao}
          onChange={(evento) => setPublicacao(evento.target.value)}
          aria-label="Publicação"
          className={`${CAMPO} border-line`}
        >
          <option value="">No site e fora</option>
          <option value="publicado">Só no site</option>
          <option value="rascunho">Só fora do site</option>
        </select>
      </BarraDeFiltros>

      {carregando ? (
        <div className="space-y-3" aria-busy="true">
          {[0, 1, 2].map((indice) => (
            <div key={indice} className="h-24 animate-pulse rounded-2xl bg-card" />
          ))}
        </div>
      ) : visiveis.length === 0 ? (
        <Vazio>
          {total === 0
            ? "Nenhum empreendimento cadastrado ainda."
            : "Nenhum empreendimento com esses filtros."}
          {total === 0 && (
            <button
              type="button"
              onClick={() => setForm({})}
              className="ml-1 inline-flex min-h-11 items-center text-gold hover:underline"
            >
              Cadastrar o primeiro
            </button>
          )}
        </Vazio>
      ) : (
        <ul className="divide-y divide-line border-t border-line">
          {visiveis.slice(0, limite).map((item) => (
            <Linha
              key={item.id}
              e={item}
              onEditar={(empreendimento) => setForm({ emp: empreendimento })}
              onMudar={mudar}
              docsComerciais={docsPorEmp[String(item.id)]}
            />
          ))}
        </ul>
      )}

      {!carregando && visiveis.length > limite && (
        <button type="button" onClick={() => setLimite((n) => n + POR_PAGINA)}
          className="mx-auto flex h-11 items-center gap-2 rounded-xl border border-line px-5 text-sm text-ink-2 transition-colors hover:border-gold hover:text-ink">
          Mostrar mais {Math.min(POR_PAGINA, visiveis.length - limite)} <span className="text-ink-3">({limite} de {visiveis.length})</span>
        </button>
      )}

      {form && (
        <EmpreendimentoForm
          key={form.emp?.id ?? "novo"}
          empreendimento={form.emp}
          construtoras={construtoras}
          onConstrutoraCriada={(nova) =>
            setConstrutoras((atual) =>
              [...atual, nova].sort((a, b) => a.nome.localeCompare(b.nome))
            )
          }
          onClose={() => setForm(null)}
          onDocumentosAtualizados={(empreendimentoId, documentos) => {
            setDocsPorEmp((atual) => ({ ...atual, [String(empreendimentoId)]: documentos }));
          }}
          onCapaAtualizada={(empreendimentoId, capaUrl) => {
            setLista((atual) => atual.map((item) => String(item.id) === String(empreendimentoId)
              ? { ...item, capa_url: capaUrl } : item));
          }}
          onTipologiasAtualizadas={(empreendimentoId, tipologias) => {
            setLista((atual) =>
              atual.map((item) =>
                String(item.id) === String(empreendimentoId)
                  ? { ...item, tipologias }
                  : item
              )
            );
          }}
          onSalvo={(salvo, novo) => {
            if (novo) setDocsPorEmp((atual) => ({ ...atual, [String(salvo.id)]: [] }));
            setLista((atual) =>
              novo
                ? [salvo, ...atual]
                : atual.map((item) =>
                    item.id === salvo.id ? { ...item, ...salvo } : item
                  )
            );
            setForm(null);
          }}
        />
      )}
    </div>
  );
}
