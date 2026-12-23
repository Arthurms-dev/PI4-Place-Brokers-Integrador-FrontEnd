import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { formatPhone, whatsappUrl } from "@/lib/contact";
import { formatDateTime } from "@/lib/format";
import { LEAD_STATUSES, formatLocation } from "@/lib/leads";
import { LeadStatusBadge } from "./LeadStatusBadge";
import { rotuladorDePessoas } from "@/lib/pessoas";
import { LeadAtividades } from "@/components/leads/LeadAtividades";
import { SEGMENTOS } from "@/lib/precoCatalogo";

const selectClass =
  "h-12 w-full rounded-xl border border-line bg-card-2 px-3 text-[15px] text-ink outline-none scheme-dark focus:border-gold";
const linkButton =
  "inline-flex h-11 items-center gap-2 rounded-xl border border-line px-3.5 text-[15px] text-ink-2 transition-colors hover:border-gold hover:text-ink";

function Section({ title, children }) {
  return (
    <section className="border-t border-line-soft px-5 py-4">
      <h3 className="mb-2 text-base font-bold">{title}</h3>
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
        className="fixed inset-0 z-40 cursor-default bg-black/55"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Detalhes do lead ${lead.nome}`}
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col overflow-y-auto border-l border-line bg-side"
      >
        <header className="flex items-start gap-3 px-5 py-5">
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl font-bold tracking-tight">{lead.nome}</h2>
            <div className="mt-1">
              <LeadStatusBadge status={lead.status} />
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="grid size-11 cursor-pointer place-items-center rounded-xl border border-line text-ink-2 hover:border-gold hover:text-ink"
          >
            <Icon name="x" className="size-4" />
          </button>
        </header>

        <Section title="Contato">
          <dl className="space-y-1 text-[15px]">
            <div className="flex gap-2">
              <dt className="w-20 shrink-0 text-ink-2">Telefone</dt>
              <dd>{formatPhone(lead.telefone) || "—"}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-20 shrink-0 text-ink-2">E-mail</dt>
              <dd className="break-all">{lead.email || "—"}</dd>
            </div>
          </dl>
          <div className="mt-3 flex flex-wrap gap-2">
            {whatsapp && (
              <a href={whatsapp} target="_blank" rel="noreferrer" className={linkButton}>
                <Icon name="messageCircle" className="size-4" /> WhatsApp
              </a>
            )}
            {lead.telefone && (
              <a href={`tel:${lead.telefone}`} className={linkButton}>
                <Icon name="phone" className="size-4" /> Ligar
              </a>
            )}
            {lead.email && (
              <a href={`mailto:${lead.email}`} className={linkButton}>
                <Icon name="mail" className="size-4" /> E-mail
              </a>
            )}
          </div>
        </Section>

        <Section title="Interesse">
          {lead.empreendimento ? (
            <div className="flex items-start gap-2 text-[15px]">
              <Icon name="mapPin" className="mt-0.5 size-4 text-gold" />
              <div>
                <div className="font-medium">{lead.empreendimento.nome}</div>
                <div className="text-ink-3">{formatLocation(lead.empreendimento)}</div>
              </div>
            </div>
          ) : (
            <p className="text-[15px] text-ink-3">{SEGMENTOS[lead.segmento] ? `${SEGMENTOS[lead.segmento]} (ainda não escolheu o empreendimento)` : "Nenhum empreendimento associado."}</p>
          )}
          <p className="mt-2 text-[15px] text-ink-3">
            Recebido em {formatDateTime(lead.criadoEm)}, origem: {lead.origem}
          </p>
        </Section>

        <Section title="Mensagem do cliente">
          <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-ink-2">
            {lead.mensagem || "O cliente não deixou mensagem."}
          </p>
        </Section>

        <Section title="Histórico e próximo contato">
          <LeadAtividades leadId={lead.id} />
        </Section>

        <Section title="Gerenciar">
          <div className="space-y-3">
            <label className="block text-[15px] text-ink-2">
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

            <label className="block text-[15px] text-ink-2">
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
                <span className="mt-1 block text-[15px] text-ink-3">Nenhum corretor cadastrado ainda.</span>
              )}
            </label>
            {assignNotice && (
              <p role="status" className="rounded-xl bg-ok/10 px-3 py-2.5 text-[15px] text-ok">
                {assignNotice}
              </p>
            )}
          </div>
        </Section>

        <footer className="mt-auto border-t border-line-soft px-5 py-4">
          {confirmingConvert && lead.status !== "convertido" ? (
            <div role="group" aria-label="Confirmar conversão">
              <p className="text-[15px] leading-relaxed text-ink-2">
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
                <button type="button" onClick={() => setConfirmingConvert(false)} className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-line px-4 text-[15px] text-ink-2 transition-colors hover:border-gold hover:text-ink">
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
                <Icon name="calendar" className="size-4" /> Agendar visita
              </Link>
            </div>
          )}
        </footer>
      </aside>
    </>
  );
}