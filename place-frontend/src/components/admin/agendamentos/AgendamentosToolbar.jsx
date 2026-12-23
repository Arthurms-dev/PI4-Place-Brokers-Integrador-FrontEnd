import { CAMPO } from "@/components/admin/equipe/ui";
import { BarraDeFiltros } from "@/components/ui/BarraDeFiltros";
import { rotuladorDePessoas } from "@/lib/pessoas";

const STATUS_OPCOES = [
  { value: "", label: "Todos os status" },
  { value: "agendado", label: "Agendado" },
  { value: "confirmado", label: "Confirmado" },
  { value: "realizado", label: "Realizado" },
  { value: "cancelado", label: "Cancelado" },
  { value: "nao_compareceu", label: "Não compareceu" },
];

const TIPO_OPCOES = [
  { value: "", label: "Todos os tipos" },
  { value: "visita_imovel", label: "Visita ao imóvel" },
  { value: "reuniao_escritorio", label: "Reunião no escritório" },
];

export default function AgendamentosToolbar({ filtros, onFiltrosChange, corretores = [] }) {
  const atualizar = (campo) => (e) => onFiltrosChange({ ...filtros, [campo]: e.target.value });
  const rotuloCorretor = rotuladorDePessoas(corretores);
  const campo = `${CAMPO} border-line focus:border-gold`;
  return (
    <BarraDeFiltros ativos={Object.values(filtros).filter(Boolean).length}>
      <select value={filtros.status} onChange={atualizar("status")} aria-label="Filtrar por status" className={campo}>
        {STATUS_OPCOES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <select value={filtros.tipo} onChange={atualizar("tipo")} aria-label="Filtrar por tipo" className={campo}>
        {TIPO_OPCOES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <select value={filtros.corretorId} onChange={atualizar("corretorId")} aria-label="Filtrar por corretor" className={campo}>
        <option value="">Todos os corretores</option>
        {corretores.map((c) => <option key={c.id} value={c.id}>{rotuloCorretor(c)}</option>)}
      </select>
    </BarraDeFiltros>
  );
}
