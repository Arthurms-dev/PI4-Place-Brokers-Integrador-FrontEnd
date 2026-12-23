import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Abas } from "@/components/ui/Abas";
import { usePageTitle } from "@/hooks/usePageTitle";
import AcessosInternosTab, { NOME_DO_CARGO } from "@/components/admin/equipe/AcessosInternosTab";
import AprovacoesTab from "@/components/admin/equipe/AprovacoesTab";
import CorretoresTab from "@/components/admin/equipe/CorretoresTab";
import EquipesTab from "@/components/admin/equipe/EquipesTab";
import ViabilizadoresTab from "@/components/admin/equipe/ViabilizadoresTab";
import { ModalDiretoria, ModalEquipe, ModalGerente, ModalUsuarioInterno } from "@/components/admin/equipe/modais";
import { ehAutonomo } from "@/components/admin/equipe/ui";
import * as api from "@/services/admin/equipe";
import { listarConstrutoras } from "@/services/construtoras";

export default function EquipePage() {
  usePageTitle("Equipe");
  const [membros, setMembros] = useState([]);
  const [times, setTimes] = useState([]);
  const [diretorias, setDiretorias] = useState([]);
  const [construtoras, setConstrutoras] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [aba, setAba] = useState("equipes");
  const [modal, setModal] = useState(null);
  const abaDefinida = useRef(false);

  const recarregar = useCallback(async () => {
    try {
      const [m, t, d, c] = await Promise.all([api.listarMembros(), api.listarTimes(), api.listarDiretorias(), listarConstrutoras().catch(() => [])]);
      setMembros(m);
      setTimes(t);
      setDiretorias(d);
      setConstrutoras(c);
      if (!abaDefinida.current) {
        abaDefinida.current = true;
        if (m.some((x) => x.status === "pendente" && x.cargo === "corretor")) setAba("aprovacoes");
      }
    } catch (e) {
      setErro(e.message ?? "Não foi possível carregar a equipe.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    recarregar();
  }, [recarregar]);

  const mudar = useCallback(async (id, corpo) => {
    setErro("");
    try {
      const atualizado = await api.atualizarMembro(id, corpo);
      setMembros((l) => l.map((m) => (m.id === id ? { ...m, ...atualizado } : m)));
      if ("equipeId" in corpo || "status" in corpo) api.listarTimes().then(setTimes).catch(() => {});
      return atualizado;
    } catch (e) {
      setErro(e.message);
      throw e;
    }
  }, []);

  const removerTime = useCallback(async (time) => {
    setErro("");
    try {
      await api.removerTime(time.id);
      await recarregar();
    } catch (e) {
      setErro(e.message);
    }
  }, [recarregar]);

  const pendentes = useMemo(() => membros.filter((m) => m.status === "pendente" && m.cargo === "corretor"), [membros]);
  const corretores = useMemo(() => membros.filter((m) => m.cargo === "corretor"), [membros]);
  const aprovadosPlace = useMemo(() => corretores.filter((m) => m.status === "aprovado" && m.ativo && !ehAutonomo(m)), [corretores]);
  const gerentes = useMemo(() => membros.filter((m) => m.cargo === "gerente"), [membros]);
  const autonomos = useMemo(() => corretores.filter(ehAutonomo), [corretores]);
  const internos = useMemo(() => membros.filter((m) => NOME_DO_CARGO[m.cargo] && m.cargo !== "viabilizador"), [membros]);
  const viabilizadores = useMemo(() => membros.filter((m) => m.cargo === "viabilizador" && m.status === "aprovado"), [membros]);

  const abas = [
    ["aprovacoes", "Aprovações", pendentes.length],
    ["equipes", "Equipes da Place", times.length],
    ["autonomos", "Autônomos", autonomos.length],
    ["todos", "Todos os corretores", corretores.length],
    ["internos", "Acessos internos", internos.length],
    ["viabilizadores", "Viabilizadores", viabilizadores.length],
  ];

  if (carregando) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Carregando equipe">
        <div className="h-11 w-48 animate-pulse rounded-xl bg-card" />
        <div className="h-11 w-full max-w-xl animate-pulse rounded-xl bg-card" />
        <div className="grid gap-3 lg:grid-cols-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-card" />)}</div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div className="animate-fade-up">
        <h1>Equipe</h1>
        <p className="mt-1 max-w-2xl text-[15px] text-ink-2">Corretores, equipes e quem tem acesso ao sistema.</p>
      </div>

      {erro && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">{erro}</p>}

      <Abas rotulo="Equipe" itens={abas} ativo={aba} onEscolher={setAba} />

      <div key={aba}>
        {aba === "aprovacoes" && <AprovacoesTab pendentes={pendentes} construtoras={construtoras} onMudar={mudar} />}
        {aba === "equipes" && (
          <EquipesTab
            times={times} diretorias={diretorias} corretoresPlace={aprovadosPlace} onMudar={mudar}
            onNovaEquipe={() => setModal({ tipo: "equipe" })} onEditar={(time) => setModal({ tipo: "equipe", time })}
            onRemover={removerTime} onNovaDiretoria={() => setModal({ tipo: "diretoria" })} onNovoGerente={() => setModal({ tipo: "gerente" })}
          />
        )}
        {aba === "autonomos" && <CorretoresTab modo="autonomos" corretores={corretores} times={times} onMudar={mudar} />}
        {aba === "todos" && <CorretoresTab modo="todos" corretores={corretores} times={times} onMudar={mudar} />}
        {aba === "viabilizadores" && <ViabilizadoresTab viabilizadores={viabilizadores} construtoras={construtoras} onMudar={mudar} />}
        {aba === "internos" && <AcessosInternosTab membros={membros} diretorias={diretorias} onMudar={mudar} onNovo={() => setModal({ tipo: "interno" })} />}
      </div>

      {modal?.tipo === "equipe" && (
        <ModalEquipe key={modal.time?.id ?? "nova"} time={modal.time} diretorias={diretorias} gerentes={gerentes} onClose={() => setModal(null)}
          onSalvo={async () => { setModal(null); await recarregar(); }} />
      )}
      {modal?.tipo === "diretoria" && (
        <ModalDiretoria onClose={() => setModal(null)} onSalvo={async () => { setModal(null); await recarregar(); }} />
      )}
      {modal?.tipo === "interno" && (
        <ModalUsuarioInterno diretorias={diretorias} construtoras={construtoras} onClose={() => setModal(null)} onSalvo={async () => { setModal(null); await recarregar(); }} />
      )}
      {modal?.tipo === "gerente" && (
        <ModalGerente onClose={() => setModal(null)} onSalvo={async () => { setModal(null); await recarregar(); }} />
      )}
    </div>
  );
}