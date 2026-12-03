"use client";

import { useState, useTransition } from "react";
import { Pencil, Save, Wallet, X } from "lucide-react";
import { toast } from "sonner";
import { saveOpeningBalanceAction } from "@/app/(admin)/cash-flow-actions";
import { useCan } from "@/components/layout/Access";
import { DatePicker } from "@/components/shared/DatePicker";
import { FormField } from "@/components/shared/FormField";
import { MaskedInput } from "@/components/shared/MaskedInput";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { CashFlowResponse } from "@/types/cash-flow";
import { formatDateOnly, formatPrice } from "@/utils/format";
import { maskCurrency } from "@/utils/masks";

type Opening = CashFlowResponse["opening"];

/**
 * Faixa do saldo inicial: sem ele, o convite para informar; com ele, o valor e
 * a data, com Alterar. Os botões só aparecem para quem edita o fluxo.
 */
export function OpeningBalanceBar({
  opening,
  today,
}: {
  opening: Opening;
  today: string;
}) {
  const [open, setOpen] = useState(false);
  const canEdit = useCan("cash-flow", "edit");

  return (
    <>
      {opening ? (
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
          <span>
            Saldo inicial:{" "}
            <span className="font-medium text-foreground tabular-nums">
              {formatPrice(opening.amount)}
            </span>{" "}
            em {formatDateOnly(opening.startDate)}
          </span>
          {canEdit && (
            <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
              <Pencil aria-hidden="true" />
              Alterar
            </Button>
          )}
        </p>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-muted px-4 py-3 text-sm">
          <p>
            Informe quanto a clínica tinha em caixa e no banco para acompanhar o
            saldo.
          </p>
          {canEdit && (
            <Button onClick={() => setOpen(true)} className="max-sm:w-full">
              <Wallet aria-hidden="true" />
              Informar saldo inicial
            </Button>
          )}
        </div>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          {/* Só existe aberto: cada abertura começa com o valor salvo. */}
          {open && (
            <OpeningForm
              opening={opening}
              today={today}
              onClose={() => setOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function OpeningForm({
  opening,
  today,
  onClose,
}: {
  opening: Opening;
  today: string;
  onClose: () => void;
}) {
  const initialCents = opening ? Math.round(Number(opening.amount) * 100) : 0;
  const [digits, setDigits] = useState(
    initialCents === 0 ? "" : String(Math.abs(initialCents)),
  );
  const [negative, setNegative] = useState(initialCents < 0);
  const [startDate, setStartDate] = useState(opening?.startDate ?? today);
  const [error, setError] = useState<string>();
  const [saving, startSaving] = useTransition();
  // O DatePicker trabalha com a data local; hoje é o limite.
  const [year, month, day] = today.split("-").map(Number);
  const maxDate = new Date(year, month - 1, day);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!startDate) {
      setError("Informe a data.");
      return;
    }
    const cents = Number(digits || "0") * (negative ? -1 : 1);
    startSaving(async () => {
      const result = await saveOpeningBalanceAction({ cents, startDate });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      toast.success("Saldo inicial salvo.");
      onClose();
    });
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>
          {opening ? "Alterar saldo inicial" : "Informar saldo inicial"}
        </DialogTitle>
        <DialogDescription>
          Quanto a clínica tinha, somando o caixa e o banco, no começo do dia
          escolhido. Os saldos dos dias seguintes são calculados a partir dele.
        </DialogDescription>
      </DialogHeader>

      <FormField id="opening-amount" label="Valor" required>
        <MaskedInput
          id="opening-amount"
          mask={maskCurrency}
          value={digits}
          onValueChange={setDigits}
          inputMode="numeric"
          placeholder="R$ 0,00"
        />
      </FormField>
      <div className="flex items-center gap-3">
        <Switch
          id="opening-negative"
          checked={negative}
          onCheckedChange={setNegative}
        />
        <Label htmlFor="opening-negative" className="font-normal">
          O saldo estava negativo (conta no vermelho)
        </Label>
      </div>
      <FormField id="opening-date" label="Data" required error={error}>
        <DatePicker
          id="opening-date"
          name="startDate"
          maxDate={maxDate}
          initialValue={startDate}
          onValueChange={setStartDate}
        />
      </FormField>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          <X aria-hidden="true" />
          Cancelar
        </Button>
        <Button type="submit" disabled={saving}>
          <Save aria-hidden="true" />
          {saving ? "Salvando…" : "Salvar"}
        </Button>
      </DialogFooter>
    </form>
  );
}
