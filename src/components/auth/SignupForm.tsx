"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { CircleAlert, Eye, EyeOff, Rocket } from "lucide-react";
import { signupAction } from "@/app/(auth)/cadastro/actions";
import {
  validateSignup,
  type SignupErrors,
  type SignupValues,
} from "@/components/auth/signup-validation";
import { FormField } from "@/components/shared/FormField";
import { Hint } from "@/components/shared/Hint";
import { MaskedInput } from "@/components/shared/MaskedInput";
import { SEGMENTS } from "@/components/subscriptions/subscription-catalog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CompanySegment } from "@/types/company-segment";
import { formatPrice } from "@/utils/format";
import { maskCpfOrCnpj, maskPhone } from "@/utils/masks";

// Uma linha sobre cada segmento: a equipe inclusa e para quem é (os cartões de
// preço da landing). Mudou lá, muda aqui.
const SEGMENT_SUMMARY: Record<CompanySegment, string> = {
  ESSENTIAL: "1 profissional. Para quem trabalha por conta própria.",
  BARBER: "5 profissionais. Para barbearias com equipe.",
  SALON: "5 profissionais. Para salões de beleza com equipe.",
  CLINICAL: "7 profissionais. Para clínicas, estética e estúdios.",
};

/**
 * Cadastro sozinho (screens/cadastro.md): o negócio, quem administra, o
 * segmento e o aceite dos termos. Valida na tela e de novo no servidor; com
 * sucesso, a Server Action entra no sistema.
 */
export function SignupForm({
  initialSegment,
}: {
  initialSegment: CompanySegment | "";
}) {
  const [values, setValues] = useState<SignupValues>({
    companyName: "",
    document: "",
    name: "",
    email: "",
    phone: "",
    password: "",
    passwordConfirmation: "",
    segment: initialSegment,
    acceptTerms: false,
  });
  const [errors, setErrors] = useState<SignupErrors>({});
  const [message, setMessage] = useState<string>();
  const [showPassword, setShowPassword] = useState(false);
  const [pending, startTransition] = useTransition();

  function set<K extends keyof SignupValues>(key: K, value: SignupValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateSignup(values);
    setErrors(found);
    setMessage(undefined);
    const first = Object.keys(found)[0];
    if (first) {
      document.getElementById(`signup-${first}`)?.focus();
      return;
    }
    startTransition(async () => {
      // Sem erro, a action redireciona (e esta função não volta).
      const result = await signupAction(values);
      setErrors(result.fieldErrors);
      setMessage(result.message);
      const field = Object.keys(result.fieldErrors)[0];
      if (field) document.getElementById(`signup-${field}`)?.focus();
    });
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      {message && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-control border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {message}
        </p>
      )}

      {/* Segmento num select (nome e preço) para o formulário não crescer; o
          resumo do escolhido fica embaixo. Vem da landing pelo ?segmento=. */}
      <FormField
        id="signup-segment"
        label="Segmento"
        required
        error={errors.segment}
      >
        <Select
          value={values.segment}
          onValueChange={(segment) => set("segment", segment as CompanySegment)}
        >
          <SelectTrigger
            id="signup-segment"
            className="w-full"
            aria-invalid={errors.segment ? true : undefined}
          >
            <SelectValue placeholder="Escolha o seu segmento" />
          </SelectTrigger>
          {/* A lista é desenhada no <body>: repete o escuro da tela. */}
          <SelectContent className="dark">
            {SEGMENTS.map((segment) => (
              <SelectItem key={segment.key} value={segment.key}>
                {segment.label} · {formatPrice(segment.monthly)}/mês
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>
      {values.segment && (
        <p className="-mt-2 text-xs text-muted-foreground">
          {SEGMENT_SUMMARY[values.segment]}
        </p>
      )}

      {/* Campos curtos em pares (no celular, um embaixo do outro): o formulário
          cabe na tela sem rolar em monitores comuns. */}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="signup-companyName"
          label="Nome do negócio"
          required
          error={errors.companyName}
        >
          <Input
            id="signup-companyName"
            autoComplete="organization"
            placeholder="Ex.: Studio Aurora"
            value={values.companyName}
            onChange={(event) => set("companyName", event.target.value)}
            aria-invalid={errors.companyName ? true : undefined}
          />
        </FormField>
        <FormField
          id="signup-document"
          label="CPF ou CNPJ"
          required
          error={errors.document}
        >
          <MaskedInput
            id="signup-document"
            mask={maskCpfOrCnpj}
            inputMode="numeric"
            placeholder="Só os números"
            value={values.document}
            onValueChange={(digits) => set("document", digits)}
            aria-invalid={errors.document ? true : undefined}
          />
        </FormField>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="signup-name"
          label="Seu nome"
          required
          error={errors.name}
        >
          <Input
            id="signup-name"
            autoComplete="name"
            value={values.name}
            onChange={(event) => set("name", event.target.value)}
            aria-invalid={errors.name ? true : undefined}
          />
        </FormField>
        <FormField
          id="signup-phone"
          label="Celular (WhatsApp)"
          required
          error={errors.phone}
        >
          <MaskedInput
            id="signup-phone"
            mask={maskPhone}
            inputMode="tel"
            autoComplete="tel"
            placeholder="(11) 99999-9999"
            value={values.phone}
            onValueChange={(digits) => set("phone", digits)}
            aria-invalid={errors.phone ? true : undefined}
          />
        </FormField>
      </div>
      <FormField id="signup-email" label="E-mail" required error={errors.email}>
        <Input
          id="signup-email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="nome@empresa.com"
          value={values.email}
          onChange={(event) => set("email", event.target.value)}
          aria-invalid={errors.email ? true : undefined}
        />
      </FormField>
      {/* Senha e confirmação lado a lado; o olho mostra ou esconde as duas. */}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="signup-password"
          label="Senha"
          required
          error={errors.password}
        >
          <div className="relative">
            <Input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Mínimo 8 caracteres"
              value={values.password}
              onChange={(event) => set("password", event.target.value)}
              aria-invalid={errors.password ? true : undefined}
              className="pr-11"
            />
            <Hint label={showPassword ? "Esconder a senha" : "Mostrar a senha"}>
              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={
                  showPassword ? "Esconder a senha" : "Mostrar a senha"
                }
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-control p-1.5 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? (
                  <EyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <Eye className="size-4" aria-hidden="true" />
                )}
              </button>
            </Hint>
          </div>
        </FormField>
        <FormField
          id="signup-passwordConfirmation"
          label="Confirme a senha"
          required
          error={errors.passwordConfirmation}
        >
          <Input
            id="signup-passwordConfirmation"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Repita a senha"
            value={values.passwordConfirmation}
            onChange={(event) =>
              set("passwordConfirmation", event.target.value)
            }
            aria-invalid={errors.passwordConfirmation ? true : undefined}
          />
        </FormField>
      </div>

      <div className="space-y-1">
        <label className="flex items-start gap-2.5 text-sm">
          <Checkbox
            id="signup-acceptTerms"
            className="mt-0.5"
            checked={values.acceptTerms}
            onCheckedChange={(checked) => set("acceptTerms", checked === true)}
            aria-invalid={errors.acceptTerms ? true : undefined}
          />
          <span>
            Li e aceito os{" "}
            <Link href="/termos-de-uso" target="_blank" className="underline">
              termos de uso
            </Link>{" "}
            e a{" "}
            <Link href="/privacidade" target="_blank" className="underline">
              política de privacidade
            </Link>
            .
          </span>
        </label>
        {errors.acceptTerms && (
          <p className="text-sm text-destructive">{errors.acceptTerms}</p>
        )}
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        <Rocket aria-hidden="true" />
        {pending ? "Criando sua conta…" : "Começar o teste grátis"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        Já tem conta?{" "}
        <Link
          href="/login"
          className="font-medium text-primary hover:underline"
        >
          Entrar
        </Link>
      </p>
    </form>
  );
}
