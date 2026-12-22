"use client";

import { useEffect, useState } from "react";
import { Check, RotateCw, X } from "lucide-react";
import { getMergedFieldsAction } from "@/app/(admin)/term-actions";
import { DatePicker } from "@/components/shared/DatePicker";
import { FormField } from "@/components/shared/FormField";
import { fieldErrors } from "@/components/terms/send/term-fill";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { MergedField } from "@/types/term-document";

export type FillTarget = {
  id: string;
  name: string;
  /** Já preenchido: o dialog abre para alterar e fechar mantém o que havia. */
  filled: boolean;
};

type TermFillDialogProps = {
  /** Termo em preenchimento; null mantém o dialog fechado. */
  target: FillTarget | null;
  /** Valores já digitados no envio (campos iguais entre termos vêm prontos). */
  values: Record<string, string>;
  onClose: () => void;
  onSave: (fields: MergedField[], values: Record<string, string>) => void;
};

// Daqui a 10 anos: datas do atendimento podem ser futuras (ex.: retorno).
const maxFieldDate = () => {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 10);
  return date;
};

/**
 * Preenchimento de um termo no envio. Fechar sem salvar descarta o que foi
 * digitado; o `key` pelo termo faz cada abertura começar do zero.
 */
export function TermFillDialog({
  target,
  values,
  onClose,
  onSave,
}: TermFillDialogProps) {
  // Guardado para o título não sumir durante a animação de fechar.
  const [shown, setShown] = useState<FillTarget | null>(target);
  if (target && target !== shown) setShown(target);

  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        {shown && (
          <TermFillForm
            key={shown.id}
            target={shown}
            initialValues={values}
            onClose={onClose}
            onSave={onSave}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

type Load =
  | { state: "loading" }
  | { state: "error"; message: string }
  | { state: "ready"; fields: MergedField[] };

function TermFillForm({
  target,
  initialValues,
  onClose,
  onSave,
}: {
  target: FillTarget;
  initialValues: Record<string, string>;
  onClose: () => void;
  onSave: TermFillDialogProps["onSave"];
}) {
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [attempt, setAttempt] = useState(0);
  // Rascunho: só vai para o envio ao salvar.
  const [draft, setDraft] = useState<Record<string, string>>(initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Busca os campos deste termo ao abrir (e no "Tentar de novo").
  useEffect(() => {
    let active = true;
    getMergedFieldsAction([target.id])
      .then((result) => {
        if (!active) return;
        setLoad(
          result.ok
            ? { state: "ready", fields: result.fields }
            : { state: "error", message: result.message },
        );
      })
      .catch(() => {
        if (active) {
          setLoad({
            state: "error",
            message: "Não foi possível buscar as informações do documento.",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [target.id, attempt]);

  function retry() {
    setLoad({ state: "loading" });
    setAttempt((current) => current + 1);
  }

  function change(key: string, value: string) {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (load.state !== "ready") return;
    const found = fieldErrors(load.fields, draft);
    setErrors(found);
    const first = load.fields.findIndex((field) => found[field.mergeKey]);
    if (first >= 0) {
      document.getElementById(`fill-field-${first}`)?.focus();
      return;
    }
    // Só os campos deste termo seguem; o resto do rascunho é descartado.
    const saved: Record<string, string> = {};
    for (const field of load.fields) {
      saved[field.mergeKey] = (draft[field.mergeKey] ?? "").trim();
    }
    onSave(load.fields, saved);
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>{target.name}</DialogTitle>
        <DialogDescription>
          Preencha as informações do atendimento para este documento.
        </DialogDescription>
      </DialogHeader>

      {load.state === "loading" && (
        <div className="space-y-3" aria-label="Buscando…">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-4 w-1/4" />
          <Skeleton className="h-9 w-full" />
        </div>
      )}

      {load.state === "error" && (
        <div role="alert" className="space-y-3 text-sm">
          <p>{load.message}</p>
          <Button type="button" variant="outline" onClick={retry}>
            <RotateCw aria-hidden="true" />
            Tentar de novo
          </Button>
        </div>
      )}

      {load.state === "ready" &&
        (load.fields.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Este documento não tem informações para preencher.
          </p>
        ) : (
          <div className="space-y-4">
            {load.fields.map((field, index) => {
              const id = `fill-field-${index}`;
              return (
                <FormField
                  key={field.mergeKey}
                  id={id}
                  label={field.label}
                  required={field.required}
                  error={errors[field.mergeKey] || undefined}
                >
                  {field.type === "DATE" ? (
                    <DatePicker
                      id={id}
                      name={id}
                      maxDate={maxFieldDate()}
                      initialValue={draft[field.mergeKey]}
                      onValueChange={(value) => change(field.mergeKey, value)}
                    />
                  ) : (
                    <Input
                      id={id}
                      value={draft[field.mergeKey] ?? ""}
                      maxLength={200}
                      autoComplete="off"
                      onChange={(event) =>
                        change(field.mergeKey, event.target.value)
                      }
                    />
                  )}
                </FormField>
              );
            })}
          </div>
        ))}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          <X aria-hidden="true" />
          Cancelar
        </Button>
        <Button type="submit" disabled={load.state !== "ready"}>
          <Check aria-hidden="true" />
          {target.filled ? "Salvar alterações" : "Salvar"}
        </Button>
      </DialogFooter>
    </form>
  );
}
