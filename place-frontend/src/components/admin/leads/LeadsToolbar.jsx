import { BarraDeFiltros, FILTRO } from "@/components/ui/BarraDeFiltros";
import { rotuladorDePessoas } from "@/lib/pessoas";

/** A situação do lead é escolhida nos números, logo acima. */
export function LeadsToolbar({ filters, onChange, empreendimentos, corretores, total }) {
  const rotuloCorretor = rotuladorDePessoas(corretores ?? []);
  const set = (key) => (e) => onChange({ ...filters, [key]: e.target.value });
  const ativos = ["empreendimento", "corretor", "periodo"].filter((k) => filters[k] !== "todos").length;

  return (
    <div className="space-y-2">
      <BarraDeFiltros busca={filters.search} onBusca={(search) => onChange({ ...filters, search })} placeholder="Nome, telefone ou e-mail" ativos={ativos}>
        <select value={filters.empreendimento} onChange={set("empreendimento")} aria-label="Filtrar por empreendimento" className={FILTRO}>
          <option value="todos">Todos os imóveis</option>
          {empreendimentos.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
        </select>
        <select value={filters.corretor} onChange={set("corretor")} aria-label="Filtrar por corretor" className={FILTRO}>
          <option value="todos">Todos os corretores</option>
          <option value="sem">Sem corretor</option>
          {corretores.map((c) => <option key={c.id} value={c.id}>{rotuloCorretor(c)}</option>)}
        </select>
        <select value={filters.periodo} onChange={set("periodo")} aria-label="Filtrar por período" className={FILTRO}>
          <option value="todos">Todo o período</option>
          <option value="7d">Últimos 7 dias</option>
          <option value="30d">Últimos 30 dias</option>
        </select>
      </BarraDeFiltros>
      <p className="text-sm text-ink-2">{total} {total === 1 ? "lead" : "leads"}</p>
    </div>
  );
}
