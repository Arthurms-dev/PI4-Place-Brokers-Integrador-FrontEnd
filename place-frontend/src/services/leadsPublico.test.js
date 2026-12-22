import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { enviarLead } from "./leadsPublico";

describe("enviarLead (LGPD)", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, status: 201, json: async () => ({ lead: { recebido: true } }) }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it("registra o consentimento e a escolha de avisos na mensagem do lead", async () => {
    await enviarLead({ nome: "Ana", email: "ana@x.com", telefone: "81999998888", empreendimento: null, canal: "home - acesso exclusivo", consentimento: { novidades: true } });
    const corpo = JSON.parse(fetch.mock.calls[0][1].body);
    expect(corpo.mensagem).toContain("via home - acesso exclusivo");
    expect(corpo.mensagem).toContain("Autorizou o contato (política de privacidade de 21/12/2026)");
    expect(corpo.mensagem).toContain("Quer receber avisos de lançamentos");
  });

  it("pedido de pronto/usado leva o que o cliente procura e não manda empreendimentoId", async () => {
    await enviarLead({
      nome: "Ana", email: "ana@x.com", telefone: "81999998888",
      empreendimento: { id: "prontos-e-usados", title: "Imóvel pronto ou usado" },
      canal: "prontos e usados", detalhes: "3 quartos em Boa Viagem", consentimento: { novidades: false },
    });
    const corpo = JSON.parse(fetch.mock.calls[0][1].body);
    expect(corpo.mensagem).toMatch(/^Interesse em: Imóvel pronto ou usado — via prontos e usados\nProcura: 3 quartos em Boa Viagem/);
    expect(corpo.empreendimentoId).toBeUndefined();
  });

  it("sem empreendimento, manda o segmento que o cliente procura; com empreendimento, não", async () => {
    const contato = { nome: "Ana", email: "ana@x.com", telefone: "81999998888", segmento: "mcmv" };
    await enviarLead({ ...contato, empreendimento: null });
    await enviarLead({ ...contato, empreendimento: { id: "00000000-0000-4000-8000-000000000000", title: "Emp" } });
    const [semImovel, comImovel] = fetch.mock.calls.map((c) => JSON.parse(c[1].body));
    expect(semImovel.segmento).toBe("mcmv");
    expect(semImovel.mensagem).toMatch(/^Interesse geral: Minha Casa Minha Vida \(ainda não/);
    expect(comImovel).not.toHaveProperty("segmento");
  });

  it("leva a origem da campanha (utm) quando o visitante chegou por um anúncio", async () => {
    window.sessionStorage.setItem("pb_utm", JSON.stringify({ utm_source: "instagram", utm_campaign: "lanc-nov" }));
    await enviarLead({ nome: "Ana", email: "ana@x.com", telefone: "81999998888", consentimento: { novidades: false } });
    expect(JSON.parse(fetch.mock.calls[0][1].body).mensagem).toContain("Origem: utm_source=instagram, utm_campaign=lanc-nov");
    window.sessionStorage.clear();
  });

  it("sem marcar avisos, deixa claro que não quer", async () => {
    await enviarLead({ nome: "Ana", email: "ana@x.com", telefone: "81999998888", consentimento: { novidades: false } });
    expect(JSON.parse(fetch.mock.calls[0][1].body).mensagem).toContain("Não quer avisos de lançamentos");
  });
});
