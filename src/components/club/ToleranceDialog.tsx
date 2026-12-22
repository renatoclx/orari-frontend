"use client";

import { useState, useTransition } from "react";
import { Save, X } from "lucide-react";
import { toast } from "sonner";
import { saveClubToleranceAction } from "@/app/(admin)/club-actions";
import { toleranceError } from "@/components/club/subscription-rules";
import { FormField } from "@/components/shared/FormField";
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

type ToleranceDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  toleranceDays: number;
};

/** Quantos dias o cliente ainda usa o clube com a mensalidade vencida. */
export function ToleranceDialog({
  open,
  onOpenChange,
  toleranceDays,
}: ToleranceDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <ToleranceForm
          toleranceDays={toleranceDays}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function ToleranceForm({
  toleranceDays,
  onDone,
}: {
  toleranceDays: number;
  onDone: () => void;
}) {
  const [days, setDays] = useState(String(toleranceDays));
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = toleranceError(days);
    setError(found);
    if (found) return;
    startTransition(async () => {
      const result = await saveClubToleranceAction(days);
      if (result.ok) {
        toast.success("Prazo atualizado.");
        onDone();
        return;
      }
      toast.error("O prazo não foi salvo.", {
        description: result.message,
      });
    });
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>Atraso na mensalidade</DialogTitle>
        <DialogDescription>
          Vale para todos os clubes. O uso volta quando você receber.
        </DialogDescription>
      </DialogHeader>
      <FormField
        id="club-tolerance"
        label="Suspender após quantos dias"
        required
        error={error}
      >
        <Input
          id="club-tolerance"
          inputMode="numeric"
          autoComplete="off"
          className="w-24"
          value={days}
          onChange={(event) => {
            setDays(event.target.value.replace(/\D/g, "").slice(0, 2));
            setError(undefined);
          }}
          aria-invalid={error ? true : undefined}
        />
      </FormField>
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={onDone}
        >
          <X aria-hidden="true" />
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          <Save aria-hidden="true" />
          {pending ? "Salvando…" : "Salvar"}
        </Button>
      </DialogFooter>
    </form>
  );
}
