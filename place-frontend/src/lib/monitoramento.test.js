import { beforeEach, describe, expect, it, vi } from "vitest";
import { _reiniciarMonitoramento, iniciarMonitoramento, relatarErro } from "./monitoramento";

describe("monitoramento de erros carregado depois", () => {
  beforeEach(() => _reiniciarMonitoramento());

  it("sem DSN não carrega o Sentry", async () => {
    const carregar = vi.fn();
    await expect(iniciarMonitoramento({ dsn: "", carregar })).resolves.toBe(false);
    expect(carregar).not.toHaveBeenCalled();
  });

  it("erro que acontece antes de carregar vai para a fila e é enviado depois", async () => {
    const S = { init: vi.fn(), captureException: vi.fn() };
    const erro = new Error("quebrou cedo");
    relatarErro(erro, { componentStack: "x" });
    await iniciarMonitoramento({ dsn: "https://k@o.ingest.sentry.io/1", ambiente: "production", carregar: () => Promise.resolve(S) });
    expect(S.init).toHaveBeenCalledWith(expect.objectContaining({ environment: "production", tracesSampleRate: 0.1 }));
    expect(S.captureException).toHaveBeenCalledWith(erro, { extra: { componentStack: "x" } });
    relatarErro(new Error("depois"));
    expect(S.captureException).toHaveBeenCalledTimes(2);
  });

  it("falha ao baixar o Sentry não derruba nada", async () => {
    await expect(iniciarMonitoramento({ dsn: "x", carregar: () => Promise.reject(new Error("offline")) })).resolves.toBe(false);
  });
});
