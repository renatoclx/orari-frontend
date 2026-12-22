"use client";

import { useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, PenLine } from "lucide-react";
import { toast } from "sonner";
import {
  signAppTermAction,
  verifyAppTermIdentityAction,
} from "@/app/app/term-actions";
import { DatePicker } from "@/components/shared/DatePicker";
import { FormField } from "@/components/shared/FormField";
import { MaskedInput } from "@/components/shared/MaskedInput";
import {
  isIdentityReason,
  validateIdentity,
  type IdentityErrors,
} from "@/components/terms/documents/identity-check";
import {
  SignaturePad,
  type SignatureResult,
} from "@/components/terms/signature/SignaturePad";
import { Button } from "@/components/ui/button";
import { maskCpf } from "@/utils/masks";
import type { ClientTermDetail } from "@/types/app-term";

type Step = "identity" | "sign";

type AppTermSignFlowProps = {
  term: Pick<ClientTermDetail, "id" | "title" | "clientName">;
  /**
   * Assinatura guardada na conta (a última usada no app), vinda do servidor;
   * null quando não há ou o cliente a apagou.
   */
  savedSignature: SignatureResult | null;
  /** Itens de marcar escolhidos na leitura. */
  checkedItems: string[];
  /** Volta à leitura do termo. */
  onBack: () => void;
  /** Assinou: o pai volta ao detalhe (já atualizado pelo servidor). */
  onDone: () => void;
};

/**
 * Assinatura pelo app em dois passos: "Confirme seus dados" (CPF e nascimento,
 * conferidos antes de gastar o desenho) e "Assine" (tela cheia no celular).
 */
export function AppTermSignFlow({
  term,
  savedSignature,
  checkedItems,
  onBack,
  onDone,
}: AppTermSignFlowProps) {
  const [step, setStep] = useState<Step>("identity");
  const [document, setDocument] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [errors, setErrors] = useState<IdentityErrors>({});
  // Oferece a assinatura anterior; "Assinar de novo" abre o espaço de desenho.
  const [redo, setRedo] = useState(false);
  const [pending, startTransition] = useTransition();

  function goToSign() {
    const found = validateIdentity(document, birthDate);
    setErrors(found);
    if (found.document || found.birthDate) return;
    startTransition(async () => {
      const result = await verifyAppTermIdentityAction(term.id, {
        document,
        birthDate,
      });
      if (result.ok) {
        setRedo(false);
        setStep("sign");
      } else toast.error(result.message); // fica no passo, inclusive no bloqueio
    });
  }

  function sign({ image, style }: SignatureResult) {
    startTransition(async () => {
      const result = await signAppTermAction(term.id, {
        document,
        birthDate,
        image,
        style,
        checkedItems,
      });
      if (result.ok) {
        // O servidor guarda esta assinatura na conta para os próximos termos.
        toast.success("Documento assinado. Obrigado!");
        onDone();
        return;
      }
      toast.error(result.message);
      // Corrida rara: a identidade deixou de conferir; volta ao passo anterior.
      if (isIdentityReason(result.reason)) setStep("identity");
    });
  }

  if (step === "sign") {
    const reuse = savedSignature && !redo ? savedSignature : null;
    return (
      // Tela cheia: no celular deitado o espaço de assinatura precisa de toda a altura.
      <div className="fixed inset-0 z-40 flex h-dvh flex-col gap-3 bg-background p-4 pt-[max(1rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))]">
        <div>
          <h1 className="text-lg font-semibold">Assine</h1>
          <p className="truncate text-sm text-muted-foreground">{term.title}</p>
        </div>
        {reuse ? (
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-3">
            {/* Papel branco nos dois temas, como na área de assinatura. */}
            {/* eslint-disable-next-line @next/next/no-img-element -- data URL local */}
            <img
              src={reuse.image}
              alt="Sua assinatura anterior"
              className="h-32 w-full rounded-card border border-border bg-white object-contain"
            />
            <Button
              className="h-12 w-full"
              disabled={pending}
              onClick={() => sign(reuse)}
            >
              <PenLine aria-hidden="true" />
              {pending ? "Assinando…" : "Usar a mesma assinatura"}
            </Button>
            <Button
              variant="outline"
              className="h-12 w-full"
              disabled={pending}
              onClick={() => setRedo(true)}
            >
              Assinar de novo
            </Button>
            <Button
              variant="ghost"
              className="h-12 w-full"
              disabled={pending}
              onClick={() => setStep("identity")}
            >
              <ArrowLeft aria-hidden="true" />
              Voltar
            </Button>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            <SignaturePad
              fullscreen
              appActions
              // Nome do cliente congelado no termo.
              suggestedName={term.clientName}
              confirmLabel={pending ? "Assinando…" : "Assinar"}
              cancelLabel="Voltar"
              cancelIcon={ArrowLeft}
              disabled={pending}
              onConfirm={sign}
              onCancel={() => setStep("identity")}
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Confirme seus dados</h1>
        <p className="text-sm text-muted-foreground">
          Para assinar “{term.title}”, informe seu CPF e sua data de nascimento.
        </p>
        {/* Transparência: a assinatura fica guardada e o cliente sabe onde apagar. */}
        <p className="text-sm text-muted-foreground">
          Sua assinatura fica guardada no app para os próximos documentos. Você
          pode apagá-la em Menu → Documentos.
        </p>
      </header>
      {/* form: Enter (ou "Ir" no teclado do celular) avança. */}
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          goToSign();
        }}
        className="space-y-4"
      >
        <FormField id="app-sign-document" label="CPF" error={errors.document}>
          <MaskedInput
            id="app-sign-document"
            mask={maskCpf}
            value={document}
            onValueChange={setDocument}
            inputMode="numeric"
            placeholder="000.000.000-00"
            disabled={pending}
            aria-invalid={!!errors.document}
          />
        </FormField>
        <FormField
          id="app-sign-birth"
          label="Data de nascimento"
          error={errors.birthDate}
        >
          <DatePicker
            id="app-sign-birth"
            name="birthDate"
            maxDate={new Date()}
            initialValue={birthDate}
            onValueChange={setBirthDate}
          />
        </FormField>
        <Button type="submit" className="h-12 w-full" disabled={pending}>
          <ArrowRight aria-hidden="true" />
          {pending ? "Conferindo…" : "Continuar"}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-12 w-full"
          disabled={pending}
          onClick={onBack}
        >
          <ArrowLeft aria-hidden="true" />
          Voltar
        </Button>
      </form>
    </>
  );
}
