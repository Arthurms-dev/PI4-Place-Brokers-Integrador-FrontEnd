import { useCallback, useEffect, useMemo, useState } from 'react';
import { respostaDaConversa } from '@/lib/etapasLead';
import { listarAtividades, registrarAtividade } from '@/services/leadAtividades';

const TIPOS = [
  ['ligacao','Ligação'], ['whatsapp','WhatsApp'], ['email','E-mail'],
  ['visita','Visita'], ['observacao','Observação'],
];
// Tipos em que faz diferença dizer se o corretor falou mesmo com o cliente (só a conversa recomeça as 72 horas).
const DE_CONTATO = ['ligacao', 'whatsapp', 'visita'];
const AVANCOS = [['','Não, só conversamos'],['interesse','Pediu simulação ou quer visitar'],['documentos','Vai mandar documentos']];
const RESULTADOS = { conversou: 'Conversou', nao_atendeu: 'Sem resposta' };
const exibir = (d) => d ? new Date(d).toLocaleString('pt-BR', { dateStyle:'short', timeStyle:'short' }) : '';

export function LeadAtividades({ leadId, listar = listarAtividades, somenteLeitura = false }) {
  const [atividades,setAtividades] = useState([]);
  const [loading,setLoading] = useState(true);
  const [salvando,setSalvando] = useState(false);
  const [erro,setErro] = useState('');
  const [tipo,setTipo] = useState('ligacao');
  const [resultado,setResultado] = useState('');
  const [etapa,setEtapa] = useState('');
  const [retorno,setRetorno] = useState(null);
  const [descricao,setDescricao] = useState('');
  const deContato = DE_CONTATO.includes(tipo);
  const falou = deContato && resultado === 'conversou';
  const [proximoContatoEm,setProximoContatoEm] = useState('');
  const carregar = useCallback(async () => {
    setLoading(true); setErro('');
    try { setAtividades(await listar(leadId)); }
    catch(e) { setErro(e.message); }
    finally { setLoading(false); }
  },[leadId, listar]);
  useEffect(() => { carregar(); }, [carregar]);
  const proximo = useMemo(() => atividades
    .filter(a=>a.proximoContatoEm)
    .sort((a,b)=>new Date(b.criadoEm)-new Date(a.criadoEm))[0]?.proximoContatoEm,
    [atividades]);
  async function salvar(e) {
    e.preventDefault(); setErro(''); setRetorno(null); setSalvando(true);
    try {
      const item = await registrarAtividade(leadId, {
        tipo, descricao, ...(deContato ? { resultado } : {}), ...(falou && etapa ? { etapa } : {}), proximoContatoEm: proximoContatoEm ? new Date(proximoContatoEm).toISOString() : null,
      });
      if (item.resultado === 'conversou') setRetorno(respostaDaConversa(item));
      setAtividades(old => [item, ...old]); setDescricao(''); setEtapa(''); setResultado(''); setProximoContatoEm('');
    } catch(err) { setErro(err.message); }
    finally { setSalvando(false); }
  }
  const campo = 'w-full min-h-10 rounded-lg border border-line bg-card-2 px-3 py-2 text-xs text-ink outline-none focus:border-gold';
  return <div className="space-y-4 text-xs">
    {proximo && <p className={`rounded-lg border p-3 ${new Date(proximo) < new Date() ? 'border-danger/40 bg-danger/10 text-danger' : 'border-gold/30 bg-gold/10 text-ink'}`}>
      <strong>Próximo contato:</strong> {exibir(proximo)}{new Date(proximo) < new Date() ? ' · Atrasado' : ''}
    </p>}
    {!somenteLeitura && <form onSubmit={salvar} className="space-y-2 rounded-xl border border-line-soft bg-card-2/40 p-3">
      <label className="block space-y-1">Tipo de atividade
        <select className={campo} value={tipo} onChange={e=>setTipo(e.target.value)}>
          {TIPOS.map(([v,r]) => <option key={v} value={v}>{r}</option>)}
        </select>
      </label>
      {deContato && <div role="group" aria-label="Falou com o cliente?" className="grid grid-cols-2 gap-2">
        {[['conversou','Falei com o cliente'],['nao_atendeu','Não consegui falar']].map(([v,r]) => <button key={v} type="button" aria-pressed={resultado===v} onClick={()=>setResultado(v)}
          className={`min-h-11 rounded-lg border px-2 text-xs font-medium ${resultado===v ? 'border-gold bg-gold/15 text-gold' : 'border-line text-ink-2 hover:text-ink'}`}>{r}</button>)}
      </div>}
      {falou && <label className="block space-y-1">O cliente avançou?
        <select className={campo} value={etapa} onChange={e=>setEtapa(e.target.value)}>
          {AVANCOS.map(([v,r]) => <option key={v} value={v}>{r}</option>)}
        </select>
      </label>}
      <label className="block space-y-1">Resumo do atendimento
        <textarea className={campo} value={descricao} onChange={e=>setDescricao(e.target.value)}
          maxLength={2000} required rows={3} placeholder="Ex.: Ligação realizada; cliente pediu condições de pagamento." />
      </label>
      <label className="block space-y-1">Próximo contato (opcional)
        <input className={campo} type="datetime-local" value={proximoContatoEm} onChange={e=>setProximoContatoEm(e.target.value)} />
      </label>
      <button disabled={salvando || descricao.trim().length < (deContato ? 5 : 1) || (deContato && !resultado)} type="submit" className="rounded-lg bg-gold px-4 py-2.5 font-semibold text-[#1a1408] disabled:opacity-40">
        {salvando ? 'Salvando…' : 'Registrar atendimento'}
      </button>
    </form>}
    {retorno && <p role="status" className="rounded-lg border border-gold/30 bg-gold/10 p-3 leading-relaxed"><strong>{retorno.titulo}</strong> {retorno.detalhe}</p>}
    {erro && <p role="alert" className="text-danger">{erro}</p>}
    {loading ? <p className="text-ink-3">Carregando histórico…</p> : atividades.length ? (
      <ol className="space-y-2 border-l border-line pl-4">
        {atividades.map(a=><li key={a.id} className="relative rounded-lg border border-line-soft bg-card-2 p-3">
          <p className="font-semibold">{TIPOS.find(([v])=>v===a.tipo)?.[1] ?? a.tipo} · {exibir(a.criadoEm)}{a.resultado && <span className={a.resultado === 'conversou' ? 'text-emerald-300' : 'text-ink-2'}> · {RESULTADOS[a.resultado]}</span>}</p>
          <p className="mt-1 whitespace-pre-wrap text-ink-2">{a.descricao}</p>
          {a.proximoContatoEm && <p className="mt-2 text-gold">Retornar em {exibir(a.proximoContatoEm)}</p>}
        </li>)}
      </ol>
    ) : <p className="text-ink-3">Nenhum atendimento registrado ainda.</p>}
  </div>;
}

export function LeadAtividadesToggle({ leadId, ...opcoes }) {
  const [aberto,setAberto] = useState(false);
  return <div className="border-t border-line-soft pt-2">
    <button type="button" onClick={()=>setAberto(v=>!v)} aria-expanded={aberto}
      className="min-h-10 text-xs font-medium text-gold hover:underline">
      {aberto ? 'Ocultar histórico' : opcoes.somenteLeitura ? 'Ver histórico' : 'Histórico e próximo contato'}
    </button>
    {aberto && <LeadAtividades leadId={leadId} {...opcoes} />}
  </div>;
}
