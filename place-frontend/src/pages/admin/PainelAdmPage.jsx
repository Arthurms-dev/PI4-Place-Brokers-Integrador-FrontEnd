import { useOutletContext } from "react-router-dom";
import { PendenciasDoAdmin } from "@/components/admin/painel-adm/PendenciasDoAdmin";
import { ResumoOperacional } from "@/components/admin/painel-adm/ResumoOperacional";
import { ProcuraELeads } from "@/components/admin/painel-adm/ProcuraELeads";
import { AvisoNotificacoes } from "@/components/leads/AvisoNotificacoes";
import { FeedCard } from "@/components/admin/painel-adm/FeedCard";
import { useAsyncData} from "@/hooks/useAsyncData";
import { usePageTitle} from "@/hooks/usePageTitle";
import { getAvisosSeguranca } from "@/services/painel";
import { listarEmpreendimentos } from "@/services/empreendimentos";
import { criarFeedsDoCatalogo } from "@/components/admin/painel-adm/catalogoFeeds";
import { agruparAvisosIguais } from "@/components/admin/painel-adm/agruparAvisos";

const hoje = () => new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Recife" }).replace(/^./, (l) => l.toUpperCase());

export default function PainelAdmPage (){
    usePageTitle("Painel Administrativo");

    const { user } = useOutletContext();
    const avisos = useAsyncData(getAvisosSeguranca);
    const alerts = { ...avisos, data: agruparAvisosIguais(avisos.data) };
    const catalogo = useAsyncData(listarEmpreendimentos);
    const { pendencias, atualizacoes } = criarFeedsDoCatalogo(catalogo);

    return (
        <div className="pb-painel-animado flex flex-col gap-6">
        <div>
            <p className="pb-eyebrow">{hoje()}</p>
            <h1 className="pb-page-title">Olá, {user.name.split(" ")[0]}</h1>
            <p className="mt-1 text-[0.9375rem] text-ink-2">Como a Place está hoje e o que precisa de você.</p>
            </div>

            <AvisoNotificacoes usuarioId={user.id} titulo="Receba os avisos no celular"
                texto="O celular toca quando um lead ficar sem corretor depois das 10h, mesmo com o site fechado." />

            <PendenciasDoAdmin />

            <ResumoOperacional/>

            <ProcuraELeads />

            <section className="grid gap-4 lg:grid-cols-3">
                <FeedCard title="Pendências dos imóveis" description="O que falta nos que já estão no site" icon="activity" feed={pendencias} emptyLabel="Nenhuma pendência identificada nos imóveis publicados." />
                <FeedCard title="Cadastros atualizados" description="Últimas mudanças no catálogo" icon="refresh" feed={atualizacoes} emptyLabel="Nenhum cadastro atualizado encontrado." />
                <FeedCard title="Segurança" description="Tentativas de acesso que o sistema registrou" icon="bell" feed={alerts} emptyLabel="Nenhuma tentativa registrada." />
            </section>
        </div>
    );
}
