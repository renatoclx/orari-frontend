"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { toast } from "sonner";
import { signInPersonAction } from "@/app/(admin)/term-actions";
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
import { maskCpf } from "@/utils/masks";
import type { TermDetail } from "@/types/term-document";

type Step = "read" | "identity" | "sign";

// Erros de identidade (dados errados ou bloqueio) voltam ao passo 2; os demais ficam onde estão.
const isIdentityError = (message: string) =>
  message.startsWith("Dados não conferem") ||
  message.startsWith("Muitas tentativas");

type InPersonSignDialogProps = {
  term: Pick<
    TermDetail,
    "id" | "title" | "subtitle" | "body" | "checkItems" | "client"
  >;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * Assinatura do cliente neste aparelho, em tela cheia: lê o termo, confirma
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
  const [error, setError] = useState<string>();
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  function reset() {
    setStep("read");
    setChecked([]);
    setDocument("");
    setBirthDate("");
    setError(undefined);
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

  function goToSign() {
    if (document.length !== 11 || !birthDate) {
      setError("Informe o CPF e a data de nascimento.");
      return;
    }
    setError(undefined);
    setStep("sign");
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
      if (isIdentityError(result.message)) {
        setError(result.message);
        setStep("identity");
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={!done}
        className="h-dvh max-h-none w-screen max-w-none grid-rows-[minmax(0,1fr)] rounded-none p-4 sm:max-w-none sm:p-6"
      >
        {done ? (
          <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
            <Check className="size-12 text-success" aria-hidden="true" />
            <DialogTitle className="text-2xl">
              Termo assinado. Obrigado!
            </DialogTitle>
            <DialogDescription className="sr-only">
              A assinatura foi registrada.
            </DialogDescription>
            <Button onClick={() => handleOpenChange(false)}>
              <ArrowLeft aria-hidden="true" />
              Voltar ao termo
            </Button>
          </div>
        ) : (
          <div
            className={cn(
              "mx-auto flex w-full max-w-3xl flex-col gap-4",
              // Assinar: a coluna tem a altura exata do diálogo, para os botões nunca saírem da tela.
              step === "sign" && "h-full min-h-0 gap-2",
              step !== "sign" && "content-start",
            )}
          >
            {step === "sign" ? (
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
              <DialogHeader>
                <DialogTitle className="text-xl">{term.title}</DialogTitle>
                <DialogDescription>
                  {step === "read"
                    ? "Leia com atenção. Ao assinar, você concorda com este termo."
                    : "Confirme seus dados"}
                </DialogDescription>
              </DialogHeader>
            )}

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
                  className="h-12 w-full sm:w-auto sm:self-end"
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
                <FormField id="sign-document" label="CPF">
                  <MaskedInput
                    id="sign-document"
                    mask={maskCpf}
                    value={document}
                    onValueChange={setDocument}
                    inputMode="numeric"
                    placeholder="000.000.000-00"
                  />
                </FormField>
                <FormField id="sign-birth" label="Data de nascimento">
                  <DatePicker
                    id="sign-birth"
                    name="birthDate"
                    maxDate={new Date()}
                    initialValue={birthDate}
                    onValueChange={setBirthDate}
                  />
                </FormField>
                {error && (
                  <p role="alert" className="text-sm text-destructive">
                    {error}
                  </p>
                )}
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep("read")}
                  >
                    <ArrowLeft aria-hidden="true" />
                    Voltar
                  </Button>
                  <Button type="submit">
                    <ArrowRight aria-hidden="true" />
                    Continuar
                  </Button>
                </div>
              </form>
            )}

            {step === "sign" && (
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
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
