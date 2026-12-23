import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { ativarNotificacoes, chavePublica, estadoNotificacoes, precisaInstalarNoIOS, suportaNotificacoes } from "@/lib/notificacoes";

const CHAVE_DISPENSA = "placebrokers_aviso_notificacao_dispensado";
// Quem ligou os avisos neste aparelho: a inscrição é de uma conta só, e outra conta que entrar aqui precisa ligar a dela.
const CHAVE_DONO = "placebrokers_aviso_notificacao_conta";
const ler = (chave) => {
  try { return localStorage.getItem(chave); } catch { return null; }
};
const gravar = (chave, valor) => {
  try { localStorage.setItem(chave, valor); } catch { /* sem armazenamento: vale só agora */ }
};

/** Convite para receber os avisos no celular (some depois de ativado). O texto diz o que cada cargo recebe. */
export function AvisoNotificacoes({
  usuarioId,
  titulo = "Avise no celular quando chegar lead",
  texto = "O celular toca na hora, mesmo com o site fechado. Quem liga primeiro leva o cliente.",
}) {
  const chaveDispensa = `${CHAVE_DISPENSA}_${usuarioId}`;
  const [chave, setChave] = useState(null);
  const [estado, setEstado] = useState("carregando");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [dispensado, setDispensado] = useState(() => Boolean(ler(chaveDispensa)));

  useEffect(() => {
    if (!suportaNotificacoes()) return setEstado("indisponivel");
    let ativo = true;
    Promise.all([chavePublica(), estadoNotificacoes()]).then(([c, e]) => {
      if (!ativo) return;
      setChave(c);
      setEstado(!c ? "indisponivel" : e === "ativo" && ler(CHAVE_DONO) !== usuarioId ? "pendente" : e);
    });
    return () => { ativo = false; };
  }, [usuarioId]);

  if (dispensado || ["carregando", "indisponivel", "ativo"].includes(estado)) {
    // iPhone sem o app instalado: o navegador nem oferece push; vale ensinar a instalar.
    if (!dispensado && estado === "indisponivel" && precisaInstalarNoIOS()) {
      return (
        <Cartao onDispensar={dispensar}>
          <b className="block text-[14px] font-medium">Receba os avisos no iPhone</b>
          <span className="block text-[13px] text-ink-2">Toque em Compartilhar e depois em <b>Adicionar à Tela de Início</b>. Abra a Place por lá e ative os avisos.</span>
        </Cartao>
      );
    }
    return null;
  }

  function dispensar() {
    gravar(chaveDispensa, "1");
    setDispensado(true);
  }

  async function ativar() {
    setOcupado(true);
    setErro("");
    try {
      const novo = await ativarNotificacoes(chave);
      if (novo === "ativo") gravar(CHAVE_DONO, usuarioId);
      setEstado(novo);
    } catch (e) {
      setErro(e.message || "Não foi possível ativar agora.");
    } finally {
      setOcupado(false);
    }
  }

  if (estado === "bloqueado") {
    return (
      <Cartao onDispensar={dispensar}>
        <b className="block text-[14px] font-medium">Notificações bloqueadas</b>
        <span className="block text-[13px] text-ink-2">Para receber os avisos, libere as notificações deste site nas configurações do navegador.</span>
      </Cartao>
    );
  }

  return (
    <Cartao onDispensar={dispensar}>
      <b className="block text-[14px] font-medium">{titulo}</b>
      <span className="block text-[13px] text-ink-2">{texto}</span>
      <button type="button" onClick={ativar} disabled={ocupado}
        className="mt-2 inline-flex h-11 items-center gap-2 rounded-lg bg-gold-gradient px-4 text-[13px] font-semibold text-[#1a1408] disabled:opacity-60">
        <Icon name="bell" className="size-4" /> {ocupado ? "Ativando..." : "Ativar avisos"}
      </button>
      {erro && <p role="alert" className="mt-1 text-[13px] text-danger">{erro}</p>}
    </Cartao>
  );
}

function Cartao({ children, onDispensar }) {
  return (
    <section className="flex items-start gap-3 rounded-xl border border-gold/40 bg-gold/10 p-4">
      <Icon name="bell" className="mt-0.5 size-4.5 shrink-0 text-gold" />
      <div className="min-w-0 flex-1">{children}</div>
      <button type="button" onClick={onDispensar} aria-label="Dispensar" className="-m-1.5 grid size-11 shrink-0 place-items-center rounded-full text-ink-3 hover:bg-white/5 hover:text-ink">
        <Icon name="x" className="size-4" />
      </button>
    </section>
  );
}
