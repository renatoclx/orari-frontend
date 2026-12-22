"use client";

import { useState, useTransition } from "react";
import { Ban, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { cancelTermAction, revokeTermAction } from "@/app/(admin)/term-actions";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export type TermReasonKind = "cancel" | "revoke";

// Textos de cada ação: cancelar vale antes de assinado; revogar, depois.
const COPY = {
  cancel: {
    title: "Cancelar documento?",
    description:
      "O documento deixa de valer e não poderá mais ser assinado. Isso não pode ser desfeito.",
    confirm: "Cancelar documento",
    pending: "Cancelando…",
    success: "Documento cancelado.",
    failure: "Não foi possível cancelar o documento.",
    icon: Ban,
  },
  revoke: {
    title: "Registrar revogação?",
    description:
      "O documento assinado continua guardado, mas passa a constar como revogado. Isso não pode ser desfeito.",
    confirm: "Registrar revogação",
    pending: "Registrando…",
    success: "Revogação registrada.",
    failure: "Não foi possível registrar a revogação.",
    icon: Undo2,
  },
} as const;

type TermReasonDialogProps = {
  /** Termo alvo; null mantém o diálogo fechado. */
  term: { id: string; title: string } | null;
  kind: TermReasonKind;
  onClose: () => void;
};

/** Pede o motivo (3 a 500 letras, como na API) e cancela ou registra a revogação. */
export function TermReasonDialog({
  term,
  kind,
  onClose,
}: TermReasonDialogProps) {
  const [reason, setReason] = useState("");
  const [showError, setShowError] = useState(false);
  const [pending, startTransition] = useTransition();
  const copy = COPY[kind];
  const valid = reason.trim().length >= 3;

  function close() {
    setReason("");
    setShowError(false);
    onClose();
  }

  function confirm() {
    if (!term) return;
    if (!valid) {
      setShowError(true);
      return;
    }
    const target = term;
    startTransition(async () => {
      const action = kind === "cancel" ? cancelTermAction : revokeTermAction;
      const result = await action(target.id, reason.trim());
      if (result.ok) {
        toast.success(copy.success, { description: target.title });
        close();
      } else {
        toast.error(copy.failure, { description: result.message });
      }
    });
  }

  return (
    <ConfirmDialog
      open={term !== null}
      onOpenChange={(open) => !open && close()}
      title={copy.title}
      description={copy.description}
      confirmLabel={copy.confirm}
      pendingLabel={copy.pending}
      cancelLabel="Voltar"
      destructive
      icon={copy.icon}
      pending={pending}
      onConfirm={confirm}
    >
      <div className="space-y-2">
        <Label htmlFor="term-reason">Motivo</Label>
        <Textarea
          id="term-reason"
          value={reason}
          onChange={(event) => {
            setReason(event.target.value);
            setShowError(false);
          }}
          maxLength={500}
          rows={3}
          aria-invalid={showError || undefined}
        />
        {showError && (
          <p role="alert" className="text-sm text-destructive">
            Informe o motivo, com pelo menos 3 letras.
          </p>
        )}
      </div>
    </ConfirmDialog>
  );
}
