import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { FormField, fieldInputClass } from "@/components/auth/FormField";
import { usePageTitle } from "@/hooks/usePageTitle";
import { authService, AuthError } from "@/services/authService";
import PasswordField from "@/components/auth/PasswordField";
import { useFocoNoPrimeiroErro } from "@/components/auth/useFocoNoPrimeiroErro";
import { mascarar } from "@/components/site/FormularioContato";

const UFS = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];

const VINCULOS = [
  { value: "interno", label: "Corretor da Place Brokers" },
  { value: "externo", label: "Corretor parceiro (externo)" },
];

export default function RegisterPage() {
  usePageTitle("Criar conta");

  const [form, setForm] = useState({
    name: "", email: "", telefone: "", role: "CORRETOR", vinculo: "", creci: "", uf: "", construtoraId: "", password: "", confirmPassword: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const formRef = useRef(null);
  useFocoNoPrimeiroErro(formRef, fieldErrors);

  const ehCorretor = form.role === "CORRETOR";
  const handleChange = (field) => (e) => setForm((f) => ({ ...f, [field]: field === "telefone" ? mascarar(e.target.value) : e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    setFieldErrors({});
    setSubmitting(true);
    try {
      const payload = { ...form };
      if (!ehCorretor) {
        payload.vinculo = undefined;
        payload.creci = undefined;
      }
      if (payload.vinculo !== "externo") payload.uf = undefined;
      payload.construtoraId = undefined;
      await authService.register(payload);
      setEnviado(true);
    } catch (err) {
      if (err instanceof AuthError) {
        const erros = { ...(err.fieldErrors ?? {}) };
        if (erros.nome) erros.name = erros.nome;
        setFieldErrors(erros);
        if (err.code !== "VALIDATION_ERROR") setFormError(err.message);
      } else {
        setFormError("Erro inesperado. Tente novamente.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (enviado) {
    return (
      <Card>
        <h1 className="mb-1 text-xl font-medium">Cadastro enviado</h1>
        <p className="mb-6 text-sm text-ink-2">
          Recebemos seus dados. Um administrador vai analisar o cadastro
          {ehCorretor && form.vinculo === "externo" ? " e conferir o seu CRECI" : ""}. Você poderá entrar assim que ele
          for aprovado.
        </p>
        <Link to="/login" className="inline-flex min-h-11 items-center text-sm text-gold hover:underline">
          Voltar para o login
        </Link>
      </Card>
    );
  }

  return (
    <Card>
      <h1 className="mb-1 text-xl font-medium">Criar conta</h1>
      <p className="mb-6 text-sm text-ink-2">Cadastro para corretores. A conta fica pendente até o administrador aprovar.</p>

      <form ref={formRef} onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <FormField label="Nome completo" error={fieldErrors.name}>
          <input autoComplete="name" value={form.name} onChange={handleChange("name")} className={fieldInputClass(fieldErrors.name)} />
        </FormField>

        <FormField label="E-mail" error={fieldErrors.email}>
          <input
            type="email"
            autoComplete="username"
            value={form.email}
            onChange={handleChange("email")}
            className={fieldInputClass(fieldErrors.email)}
          />
        </FormField>

        {ehCorretor && (
          <>
            <FormField label="WhatsApp" error={fieldErrors.telefone} hint="Com DDD. É por ele que o gerente fala com você.">
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                placeholder="(81) 99999-9999"
                value={form.telefone}
                onChange={handleChange("telefone")}
                className={fieldInputClass(fieldErrors.telefone)}
              />
            </FormField>

            <FormField label="Você é" error={fieldErrors.vinculo}>
              <select value={form.vinculo} onChange={handleChange("vinculo")} className={fieldInputClass(fieldErrors.vinculo)}>
                <option value="" disabled>
                  Selecione...
                </option>
                {VINCULOS.map((v) => (
                  <option key={v.value} value={v.value}>
                    {v.label}
                  </option>
                ))}
              </select>
            </FormField>

            {form.vinculo && (
              <FormField label={form.vinculo === "externo" ? "CRECI (obrigatório)" : "CRECI (opcional)"} error={fieldErrors.creci}>
                <input value={form.creci} onChange={handleChange("creci")} className={fieldInputClass(fieldErrors.creci)} />
              </FormField>
            )}

            {form.vinculo === "externo" && (
              <FormField label="Estado em que você atua" error={fieldErrors.uf}>
                <select value={form.uf} onChange={handleChange("uf")} className={fieldInputClass(fieldErrors.uf)}>
                  <option value="" disabled>
                    Selecione...
                  </option>
                  {UFS.map((uf) => (
                    <option key={uf} value={uf}>
                      {uf}
                    </option>
                  ))}
                </select>
              </FormField>
            )}
          </>
        )}

        <FormField label="Senha" error={fieldErrors.password} hint="Mínimo de 8 caracteres.">
          <PasswordField
            autoComplete="new-password"
            value={form.password}
            onChange={handleChange("password")}
            error={fieldErrors.password}
          />
        </FormField>

        <FormField label="Confirmar senha" error={fieldErrors.confirmPassword}>
          <PasswordField
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={handleChange("confirmPassword")}
            error={fieldErrors.confirmPassword}
          />
        </FormField>

        {formError && (
          <p role="alert" className="text-xs text-danger">
            {formError}
          </p>
        )}

        <Button type="submit" disabled={submitting} className="mt-2 w-full disabled:cursor-not-allowed disabled:opacity-60">
          {submitting ? "Enviando..." : "Criar conta"}
        </Button>
        <p className="text-center text-xs text-ink-2">
          Usamos seus dados para analisar o cadastro e no seu trabalho pela Place. Veja a{" "}
          <Link to="/privacidade" target="_blank" className="-my-3.5 inline-block py-3.5 text-gold underline">política de privacidade</Link>.
        </p>
      </form>

      <p className="mt-4 text-center text-xs text-ink-2">
        Já tem conta?{" "}
        <Link to="/login" className="inline-flex min-h-11 min-w-11 items-center justify-center px-1 text-gold hover:underline">
          Entrar
        </Link>
      </p>
    </Card>
  );
}