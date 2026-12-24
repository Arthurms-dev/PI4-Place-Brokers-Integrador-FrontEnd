import { AprovarClientes } from "@/components/clientes/AprovarClientes";
import { AvisoComLink, PrecisaDeVoce } from "@/components/ui/PrecisaDeVoce";
import { useAsyncData } from "@/hooks/useAsyncData";
import { brl } from "@/lib/format";
import { getLeads } from "@/services/admin/leads";
import { listarMembros } from "@/services/admin/equipe";
import { listarVendas } from "@/services/vendas";

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

/** O que só anda se o admin agir: lead sem corretor, cadastro para aprovar e venda para confirmar. */
export function PendenciasDoAdmin() {
  const leads = useAsyncData(getLeads);
  const membros = useAsyncData(listarMembros);
  const vendas = useAsyncData(listarVendas);

  if (leads.loading || membros.loading || vendas.loading) {
    return <div className="h-28 animate-pulse rounded-2xl bg-card" aria-busy="true" aria-label="Carregando pendências" />;
  }

  // No painel de leads, quem pega é o corretor: não depende do admin.
  const semCorretor = (leads.data ?? []).filter((l) => !l.corretor && !l.noPainelDesde && !l.comGerente && ["novo", "em_atendimento"].includes(l.status)).length;
  const cadastros = (membros.data ?? []).filter((m) => m.status === "pendente" && m.cargo === "corretor").length;
  const aConfirmar = (vendas.data ?? []).filter((v) => v.status === "pendente");

  return (
    <PrecisaDeVoce>
      {(leads.error || membros.error || vendas.error) && <p role="alert" className="text-sm text-danger">Não deu para conferir todas as pendências. Atualize a página.</p>}
      {semCorretor > 0 && (
        <AvisoComLink icone="users" titulo={plural(semCorretor, "lead sem corretor", "leads sem corretor")} texto="Escolha quem vai atender." to="/admin/leads" state={{ corretor: "sem" }} acao="Distribuir" />
      )}
      {cadastros > 0 && (
        <AvisoComLink icone="userPlus" titulo={plural(cadastros, "corretor para aprovar", "corretores para aprovar")} texto="Só entram no sistema depois da sua aprovação." to="/admin/equipe" acao="Ver cadastros" />
      )}
      {aConfirmar.length > 0 && (
        <AvisoComLink icone="chart" titulo={plural(aConfirmar.length, "venda para confirmar", "vendas para confirmar")} texto={`${brl(aConfirmar.reduce((t, v) => t + Number(v.valor), 0))} esperando confirmação.`} to="/admin/vendas" acao="Decidir" />
      )}
      <AprovarClientes semCaixa />
    </PrecisaDeVoce>
  );
}
