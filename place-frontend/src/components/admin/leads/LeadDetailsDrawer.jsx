import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { formatPhone, whatsappUrl } from "@/lib/contact";
import { formatDateTime } from "@/lib/format";
import { LEAD_STATUSES, formatLocation } from "@/lib/leads";
import { LeadStatusBadge } from "./LeadStatusBadge";
import { rotuladorDePessoas } from "@/lib/pessoas";
import { LeadAtividades } from "@/components/leads/LeadAtividades";
import { SEGMENTOS } from "@/lib/precoCatalogo";
import { MOTIVOS_SAIDA } from "@/lib/saidaLead";

const selectClass =
  "h-11 w-full rounded-lg border border-line bg-card-2 px-3 text-xs text-ink outline-none scheme-dark focus:border-gold";
const linkButton =
  "inline-flex h-11 items-center gap-2 rounded-md border border-line px-3.5 text-sm text-ink-2 transition-colors hover:border-gold hover:text-ink";

function Section({ title, children }) {
  return (
    <section className="border-t border-line-soft px-5 py-4">
      <h3 className="mb-2.5 text-[0.9375rem] font-semibold">{title}</h3>
      {children}
    </section>
  );
}

export function LeadDetailsDrawer({ lead, corretores, assignNotice = "", onClose, onStatusChange, onAssign, onConvert }) {
  const rotuloCorretor = rotuladorDePessoas(corretores ?? []);
  const closeRef = useRef(null);
  // Converter tira o lead da aba "Ativos" do corretor: só vale depois de confirmar.
  const [confirmingConvert, setConfirmingConvert] = useState(false);

  useEffect(() => {
    setConfirmingConvert(false);
  }, [lead.id]);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const whatsapp = whatsappUrl(lead.telefone);

  return (
    <>
      <button
        type="button"
        aria-label="Fechar detalhes"
        onClick={onClose}
        className="animate-fade-in fixed inset-0 z-40 m-0 cursor-default bg-black/55"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Detalhes do lead ${lead.nome}`}
        className="animate-slide-left fixed inset-y-0 right-0 z-50 m-0 flex w-full max-w-md flex-col overflow-y-auto border-l border-line bg-side shadow-2xl"
      >
        <header className="flex items-start gap-3 px-5 py-5">
          <Avatar name={lead.nome} className="size-10 text-sm" />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-bold tracking-tight">{lead.nome}</h2>
            <div className="mt-1">
              <LeadStatusBadge status={lead.status} />
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="grid size-11 cursor-pointer place-items-center rounded-md border border-line text-ink-2 hover:border-gold hover:text-ink"
          >
            <Icon name="x" className="size-4" />
          </button>
        </header>

        <Section title="Contato">
          <dl className="space-y-1 text-sm">
            <div className="flex gap-2">
              <dt className="w-16 text-ink-3">Telefone</dt>
              <dd>{formatPhone(lead.telefone) || "—"}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-16 text-ink-3">E-mail</dt>
              <dd className="break-all">{lead.email || "—"}</dd>
            </div>
          </dl>
          <div className="mt-3 flex flex-wrap gap-2">
            {whatsapp && (
              <a href={whatsapp} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-md bg-[#25D366] px-3.5 text-sm font-semibold text-[#06210f] transition hover:brightness-110">
                <Icon name="messageCircle" className="size-3.5" /> WhatsApp
              </a>
            )}
            {lead.telefone && (
              <a href={`tel:${lead.telefone}`} className={linkButton}>
                <Icon name="phone" className="size-3.5" /> Ligar
              </a>
            )}
            {lead.email && (
              <a href={`mailto:${lead.email}`} className={linkButton}>
                <Icon name="mail" className="size-3.5" /> E-mail
              </a>
            )}
          </div>
        </Section>

        <Section title="Interesse">
          {lead.empreendimento ? (
            <div className="flex items-start gap-2 text-sm">
              <Icon name="mapPin" className="mt-0.5 size-3.5 text-gold" />
              <div>
                <div className="font-medium">{lead.empreendimento.nome}</div>
                <div className="text-ink-3">{formatLocation(lead.empreendimento)}</div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-ink-2">{SEGMENTOS[lead.segmento] ? `${SEGMENTOS[lead.segmento]} (ainda não escolheu o empreendimento)` : "Nenhum empreendimento associado."}</p>
          )}
          <p className="mt-2 text-sm text-ink-2">
            Recebido em {formatDateTime(lead.criadoEm)} · origem: {lead.origem}
          </p>
        </Section>

        <Section title="Mensagem do cliente">
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-2">
            {lead.mensagem || "O cliente não deixou mensagem."}
          </p>
        </Section>

        <Section title="Histórico e próximo contato">
          <LeadAtividades leadId={lead.id} />
        </Section>

        <Section title="Gerenciar">
          {/* Encerrado com motivo: só o gerente da equipe reabre, escolhendo o corretor. */}
          {lead.saidaMotivo ? (
            <p className="text-sm leading-relaxed text-ink-2">Encerrado: <span className="text-ink">{MOTIVOS_SAIDA[lead.saidaMotivo].toLowerCase()}</span>. Só o gerente da equipe reabre, escolhendo o corretor.</p>
          ) : (
          <div className="space-y-3">
            <label className="block text-xs text-ink-2">
              Status
              <select
                value={lead.status}
                onChange={(e) => onStatusChange(lead.id, e.target.value)}
                className={`${selectClass} mt-1.5`}
              >
                {LEAD_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs text-ink-2">
              Corretor responsável
              <select
                value={lead.corretor?.id ?? ""}
                onChange={(e) => onAssign(lead.id, e.target.value || null)}
                className={`${selectClass} mt-1.5`}
              >
                <option value="">Sem corretor</option>
                {corretores.map((c) => (
                  <option key={c.id} value={c.id}>
                    {rotuloCorretor(c)}
                  </option>
                ))}
              </select>
              {corretores.length === 0 && (
                <span className="mt-1 block text-sm text-ink-2">Nenhum corretor cadastrado ainda.</span>
              )}
            </label>
            {assignNotice && (
              <p role="status" className="flex items-center gap-2 rounded-lg border border-ok/40 bg-ok/10 px-3 py-2 text-xs text-ok">
                <Icon name="arrowRight" className="size-3.5" /> {assignNotice}
              </p>
            )}
          </div>
          )}
        </Section>

        {!lead.saidaMotivo && <footer className="mt-auto border-t border-line-soft px-5 py-4">
          {confirmingConvert && lead.status !== "convertido" ? (
            <div role="group" aria-label="Confirmar conversão">
              <p className="text-xs leading-relaxed text-ink-2">
                Converter <strong className="text-ink">{lead.nome}</strong> em cliente? O lead sai da aba Ativos do
                corretor{lead.corretor ? ` ${lead.corretor.nome}` : ""}.
              </p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                <Button
                  onClick={() => {
                    setConfirmingConvert(false);
                    onConvert(lead.id);
                  }}
                >
                  Confirmar conversão
                </Button>
                <button type="button" onClick={() => setConfirmingConvert(false)} className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-line px-4 text-sm text-ink-2 transition-colors hover:border-gold hover:text-ink">
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2.5">
              {lead.status !== "convertido" && (
                <Button onClick={() => setConfirmingConvert(true)}>Converter em cliente</Button>
              )}
              <Link to="/admin/agendamentos" state={{ lead: { nome: lead.nome, telefone: lead.telefone, corretorId: lead.corretor?.id, empreendimentoId: lead.empreendimento?.id } }} className={linkButton}>
                <Icon name="calendar" className="size-3.5" /> Agendar visita
              </Link>
            </div>
          )}
        </footer>}
      </aside>
    </>
  );
}