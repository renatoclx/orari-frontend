"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { removeAnamnesisImageAction } from "@/app/(admin)/anamnesis-actions";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { FormField } from "@/components/shared/FormField";
import { Textarea } from "@/components/ui/textarea";

// Mesmo limite do backend (RemoveAnamnesisImageDto).
const REASON_MAX = 500;

type RemoveImageDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientId: string;
  anamnesisId: string;
  imageId: string;
  /** Chamado depois da remoção (ex.: fechar a foto ampliada). */
  onRemoved: () => void;
};

/**
 * Remoção de uma foto gravada (só o ADMIN). O motivo é obrigatório e fica na
 * auditoria; o arquivo é apagado e a foto some da ficha e do PDF.
 */
export function RemoveImageDialog({
  open,
  onOpenChange,
  clientId,
  anamnesisId,
  imageId,
  onRemoved,
}: RemoveImageDialogProps) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function confirm() {
    const trimmed = reason.trim();
    if (!trimmed || trimmed.length > REASON_MAX) {
      setError("Informe o motivo, com até 500 caracteres.");
      document.getElementById("remove-image-reason")?.focus();
      return;
    }
    startTransition(async () => {
      const result = await removeAnamnesisImageAction(
        clientId,
        anamnesisId,
        imageId,
        trimmed,
      );
      if (!result.ok) {
        if (result.field === "reason") setError(result.message);
        toast.error("Não foi possível remover a foto.", {
          description: result.message,
        });
        return;
      }
      toast.success("Foto removida.");
      onOpenChange(false);
      onRemoved();
      router.refresh();
    });
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        // Ao fechar, o próximo uso começa limpo.
        if (!next) {
          setReason("");
          setError(undefined);
        }
      }}
      title="Remover foto"
      description="A foto sai da ficha e do PDF, e o arquivo é apagado. Não é possível desfazer. O motivo fica registrado na auditoria."
      confirmLabel="Remover"
      pendingLabel="Removendo…"
      pending={pending}
      destructive
      icon={Trash2}
      onConfirm={confirm}
    >
      <FormField id="remove-image-reason" label="Motivo" required error={error}>
        <Textarea
          id="remove-image-reason"
          rows={3}
          maxLength={REASON_MAX}
          value={reason}
          onChange={(event) => {
            setReason(event.target.value);
            setError(undefined);
          }}
          aria-invalid={error ? true : undefined}
        />
        <p className="text-right text-xs text-muted-foreground tabular-nums">
          {reason.length} de {REASON_MAX}
        </p>
      </FormField>
    </ConfirmDialog>
  );
}
