"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { toast } from "sonner";
import {
  signInPersonAction,
  verifyIdentityAction,
} from "@/app/(admin)/term-actions";
import { DatePicker } from "@/components/shared/DatePicker";
import { FormField } from "@/components/shared/FormField";
import { MaskedInput } from "@/components/shared/MaskedInput";
import {
  SignaturePad,
  type SignatureResult,
} from "@/components/terms/signature/SignaturePad";
import { TermContent } from "@/components/terms/TermContent";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import {
  isIdentityReason,
  validateIdentity,
  type IdentityErrors,
} from "./identity-check";
import { useCompactScreen } from "./use-compact-screen";
import { maskCpf } from "@/utils/masks";
import type { TermDetail } from "@/types/term-document";

type Step = "read" | "identity" | "sign";

type InPersonSignDialogProps = {
  term: Pick<
    TermDetail,
    "id" | "title" | "subtitle" | "body" | "checkItems" | "client"
  >;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * Assinatura do cliente neste aparelho: diálogo da plataforma no tablet e no
 * computador, tela cheia no celular (assina com o dedo). Lê o termo, confirma
 * CPF e nascimento e desenha a assinatura. Não há "assinar sem ler": o
 * conteúdo só é substituído pelos passos seguintes ao continuar.
 */
export function InPersonSignDialog({
  term,
  open,
  onOpenChange,
}: InPersonSignDialogProps) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("read");
  const [checked, setChecked] = useState<string[]>([]);
  const [document, setDocument] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [errors, setErrors] = useState<IdentityErrors>({});
  const compact = useCompactScreen();
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  function reset() {
    setStep("read");
    setChecked([]);
    setDocument("");
    setBirthDate("");
    setErrors({});
    setDone(false);
  }

  function handleOpenChange(next: boolean) {
    // Durante o envio, não fecha; ao terminar, volta ao detalhe já atualizado.
    if (pending) return;
    if (!next) {
      if (done) router.refresh();
      reset();
    }
    onOpenChange(next);
  }

  // Confere CPF e nascimento na API antes de liberar o desenho: o cliente
  // descobre o erro agora, não depois de assinar.
  function goToSign() {
    const found = validateIdentity(document, birthDate);
    setErrors(found);
    if (found.document || found.birthDate) return;
    startTransition(async () => {
      const result = await verifyIdentityAction(term.id, {
        document,
        birthDate,
      });
      if (result.ok) setStep("sign");
      // Erro do servidor vira toast; o cliente segue no passo 2.
      else toast.error(result.message);
    });
  }

  function handleSign({ image, style }: SignatureResult) {
    startTransition(async () => {
      const result = await signInPersonAction(term.id, {
        document,
        birthDate,
        image,
        style,
        checkedItems: checked,
      });
      if (result.ok) {
        setDone(true);
        return;
      }
      toast.error(result.message);
      // Raro (corrida): a identidade deixou de conferir; volta ao passo 2.
      if (isIdentityReason(result.reason)) setStep("identity");
    });
  }

  const signing = step === "sign";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={!done}
        className={cn(
          // Cabeçalho fixo e corpo rolável: só o corpo rola.
          "grid-rows-[auto_minmax(0,1fr)] overflow-hidden",
          compact
            ? "h-dvh max-h-none w-screen max-w-none rounded-none p-4 sm:max-w-none"
            : "max-h-[90dvh] p-6 sm:max-w-3xl",
          done && "grid-rows-1",
        )}
      >
        {done ? (
          <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
            <Check className="size-12 text-success" aria-hidden="true" />
            <DialogTitle className="text-2xl">
              Documento assinado. Obrigado!
            </DialogTitle>
            <DialogDescription className="sr-only">
              A assinatura foi registrada.
            </DialogDescription>
            <Button onClick={() => handleOpenChange(false)}>
              <ArrowLeft aria-hidden="true" />
              Voltar ao documento
            </Button>
          </div>
        ) : (
          <>
            {signing ? (
              // Cabeçalho de uma linha: o celular deitado tem pouca altura.
              <DialogHeader className="pr-8">
                <DialogTitle className="truncate text-base">
                  Assine no espaço abaixo
                </DialogTitle>
                <DialogDescription className="sr-only">
                  {term.title}
                </DialogDescription>
              </DialogHeader>
            ) : (
              <DialogHeader className="pr-8">
                <DialogTitle className="text-xl">{term.title}</DialogTitle>
                <DialogDescription>
                  {step === "read"
                    ? "Leia com atenção. Ao assinar, você concorda com este documento."
                    : "Confirme seus dados"}
                </DialogDescription>
              </DialogHeader>
            )}

            <div
              className={cn(
                "flex min-h-0 flex-col gap-4",
                // Assinar: sem rolagem; o espaço de assinatura define a altura.
                signing ? "gap-2" : "overflow-y-auto overscroll-contain",
              )}
            >
              {step === "read" && (
                <>
                  {term.subtitle && (
                    <p className="text-muted-foreground">{term.subtitle}</p>
                  )}
                  <TermContent doc={term.body} />
                  {term.checkItems.length > 0 && (
                    <ul className="space-y-3">
                      {term.checkItems.map((item) => (
                        <li key={item.key} className="flex items-start gap-3">
                          <Checkbox
                            id={`check-${item.key}`}
                            checked={checked.includes(item.key)}
                            onCheckedChange={(value) =>
                              setChecked((current) =>
                                value
                                  ? [...current, item.key]
                                  : current.filter((key) => key !== item.key),
                              )
                            }
                          />
                          <Label htmlFor={`check-${item.key}`}>
                            {item.label}
                          </Label>
                        </li>
                      ))}
                    </ul>
                  )}
                  <Button
                    className="h-12 w-full sm:h-9 sm:w-auto sm:self-end"
                    onClick={() => setStep("identity")}
                  >
                    <ArrowRight aria-hidden="true" />
                    Continuar
                  </Button>
                </>
              )}

              {step === "identity" && (
                // form: Enter (ou "Ir" no teclado do celular) avança.
                <form
                  noValidate
                  onSubmit={(event) => {
                    event.preventDefault();
                    goToSign();
                  }}
                  className="mx-auto w-full max-w-md space-y-4"
                >
                  <FormField
                    id="sign-document"
                    label="CPF"
                    error={errors.document}
                  >
                    <MaskedInput
                      id="sign-document"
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
                    id="sign-birth"
                    label="Data de nascimento"
                    error={errors.birthDate}
                  >
                    <DatePicker
                      id="sign-birth"
                      name="birthDate"
                      maxDate={new Date()}
                      initialValue={birthDate}
                      onValueChange={setBirthDate}
                    />
                  </FormField>
                  <div className="flex flex-wrap justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={pending}
                      onClick={() => setStep("read")}
                    >
                      <ArrowLeft aria-hidden="true" />
                      Voltar
                    </Button>
                    <Button type="submit" disabled={pending}>
                      <ArrowRight aria-hidden="true" />
                      {pending ? "Conferindo…" : "Continuar"}
                    </Button>
                  </div>
                </form>
              )}

              {signing && (
                // No celular o espaço é a tela toda; no diálogo, uma altura fixa confortável.
                <div className={cn("min-h-0", compact ? "flex-1" : "h-96")}>
                  <SignaturePad
                    fullscreen
                    // Nome do cliente congelado no termo.
                    suggestedName={term.client.name}
                    confirmLabel={pending ? "Assinando…" : "Assinar"}
                    cancelLabel="Voltar"
                    cancelIcon={ArrowLeft}
                    disabled={pending}
                    onConfirm={handleSign}
                    onCancel={() => setStep("identity")}
                  />
                </div>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
