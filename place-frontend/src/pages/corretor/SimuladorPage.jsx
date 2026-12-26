import { useEffect, useState } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import { Perguntas } from "@/components/simulador/Perguntas";
import { Resultado } from "@/components/simulador/Resultado";
import { usePageTitle } from "@/hooks/usePageTitle";
import { MUNICIPIOS_PE } from "@/lib/simulador/municipiosPE";
import { listarEmpreendimentos } from "@/services/empreendimentos";

const VAZIO = {
  empreendimentoId: "", valorImovel: null, cidade: "Recife", renda: null, nascimento: "",
  cotista: null, unipessoal: null, jaTeveSubsidio: null, temOutroImovel: null, temFinanciamento: null,
};

/** Os dados do cliente ficam só na memória desta tela: não vão para a API, para o endereço nem para o navegador. */
export default function SimuladorPage() {
  usePageTitle("Simulador");
  const [params] = useSearchParams();
  const corretor = useOutletContext()?.user?.name;
  const [empreendimentos, setEmpreendimentos] = useState([]);
  const [dados, setDados] = useState(VAZIO);
  const [pronto, setPronto] = useState(false);
  const mudar = (mudanca) => setDados((d) => ({ ...d, ...mudanca }));

  // Vindo de "Simular" no lead: já traz o empreendimento e o preço.
  const doLead = params.get("empreendimento");
  useEffect(() => {
    let ativo = true;
    listarEmpreendimentos()
      .then((lista) => {
        if (!ativo) return;
        setEmpreendimentos(lista);
        const emp = lista.find((e) => String(e.id) === doLead);
        if (!emp) return;
        setDados((d) => ({
          ...d,
          empreendimentoId: String(emp.id),
          valorImovel: d.valorImovel ?? (Number(emp.preco_min) || null),
          cidade: MUNICIPIOS_PE.some((m) => m.nome === emp.cidade) ? emp.cidade : d.cidade,
        }));
      })
      .catch(() => {}); // sem a lista, dá para simular digitando o valor
    return () => {
      ativo = false;
    };
  }, [doLead]);

  function trocarTela(valor) {
    setPronto(valor);
    window.scrollTo({ top: 0 });
  }

  function trocarImovel(emp) {
    mudar({ empreendimentoId: String(emp.id), valorImovel: Number(emp.preco_min), cidade: emp.cidade });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="pb-page-title">Simulador de financiamento</h1>
        <p className="mt-1.5 text-sm text-ink-2">Para imóvel novo em Pernambuco. Os dados não são salvos.</p>
      </div>
      {pronto ? (
        <Resultado
          dados={dados}
          empreendimento={empreendimentos.find((e) => String(e.id) === dados.empreendimentoId)}
          empreendimentos={empreendimentos}
          corretor={corretor}
          onTrocarImovel={trocarImovel}
          onEditar={() => trocarTela(false)}
          onNova={() => { setDados(VAZIO); trocarTela(false); }}
        />
      ) : (
        <Perguntas dados={dados} onMudar={mudar} empreendimentos={empreendimentos} onSimular={() => trocarTela(true)} />
      )}
    </div>
  );
}
