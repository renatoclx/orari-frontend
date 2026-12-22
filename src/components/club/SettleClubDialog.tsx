"use client";

import { useState, useTransition } from "react";
import { HandCoins, X } from "lucide-react";
import { toast } from "sonner";
import { settleClubPaymentAction } from "@/app/(admin)/club-actions";
import { clubTitle } from "@/components/club/club-text";
import { SettleFields } from "@/components/payments/SettleFields";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ClubSubscription } from "@/types/club";
import type { PaymentMethodItem } from "@/types/payment-method";
import { formatDateOnly, formatPrice } from "@/utils/format";

type SettleClubDialogProps = {
  item: ClubSubscription | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Métodos ativos. */
  methods: PaymentMethodItem[];
  today: string;
};

/** Receber a mensalidade (ou o adiantado) sem sair da lista de assinantes. */
export function SettleClubDialog({
  item,
  open,
  onOpenChange,
  ...rest
}: SettleClubDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {item?.openPayment && (
          <SettleForm
            item={item}
            payment={item.openPayment}
            onDone={() => onOpenChange(false)}
            {...rest}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function SettleForm({
  item,
  payment,
  methods,
  today,
  onDone,
}: {
  item: ClubSubscription;
  payment: NonNullable<ClubSubscription["openPayment"]>;
  methods: PaymentMethodItem[];
  today: string;
  onDone: () => void;
}) {
  const [methodId, setMethodId] = useState("");
  const [paidDate, setPaidDate] = useState(today);
  const [errors, setErrors] = useState<{ method?: string; paidAt?: string }>(
    {},
  );
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!methodId) {
      setErrors({ method: "Escolha o método de pagamento." });
      return;
    }
    startTransition(async () => {
      const result = await settleClubPaymentAction({
        paymentId: payment.id,
        paymentMethodId: methodId,
        paidDate: paidDate || undefined,
      });
      if (result.ok) {
        toast.success("Pagamento recebido.", {
          description: `${item.client.name}, ${formatPrice(payment.amount)}`,
        });
        onDone();
        return;
      }
      if (result.field === "paidAt") setErrors({ paidAt: result.message });
      toast.error("O pagamento não foi recebido.", {
        description: result.message,
      });
    });
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>
          {item.billing === "MONTHLY"
            ? "Receber mensalidade"
            : "Receber adiantado"}
        </DialogTitle>
        <DialogDescription>
          {item.client.name}, {clubTitle(item.club.name)}
        </DialogDescription>
      </DialogHeader>

      <div className="flex items-center justify-between gap-3 rounded-control border border-border px-3 py-2">
        <span>
          {payment.dueDate
            ? `Vence em ${formatDateOnly(payment.dueDate)}`
            : `${item.months} meses de uma vez`}
        </span>
        <span className="text-base font-semibold tabular-nums">
          {formatPrice(payment.amount)}
        </span>
      </div>
      {(item.status === "SUSPENDED" || item.status === "AWAITING_PAYMENT") && (
        <p className="rounded-control bg-muted px-3 py-2">
          {item.status === "SUSPENDED"
            ? "O clube volta a valer na hora."
            : "O clube começa com este pagamento."}
        </p>
      )}

      <SettleFields
        idPrefix="club-settle"
        methods={methods}
        methodId={methodId}
        onMethodChange={(value) => {
          setMethodId(value);
          setErrors({});
        }}
        methodError={errors.method}
        today={today}
        onDateChange={(value) => {
          setPaidDate(value);
          setErrors({});
        }}
        dateError={errors.paidAt}
      />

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
        <Button type="submit" disabled={pending || methods.length === 0}>
          <HandCoins aria-hidden="true" />
          {pending ? "Recebendo…" : "Receber"}
        </Button>
      </DialogFooter>
    </form>
  );
}
