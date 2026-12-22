"use client";

import { useEffect, useState, useTransition } from "react";
import { ArrowLeft, Ban, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import {
  cancelClubSubscriptionAction,
  getClubCancelPreviewAction,
} from "@/app/(admin)/club-actions";
import { RefundFields } from "@/components/club/RefundFields";
import { clubTitle } from "@/components/club/club-text";
import {
  cancelOutcome,
  refundError,
} from "@/components/club/subscription-rules";
import { UncoveredList } from "@/components/club/UncoveredList";
import { toCents } from "@/components/plans/plan-pricing";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import type { ClubCancelPreview, ClubSubscription } from "@/types/club";
import type { PaymentMethodItem } from "@/types/payment-method";
import { formatDateOnly } from "@/utils/format";

type CancelSubscriptionDialogProps = {
  item: ClubSubscription | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Métodos ativos, para registrar a devolução. */
  methods: PaymentMethodItem[];
  timeZone: string;
};

/** Cancelar a assinatura, mostrando antes o que acontece. */
export function CancelSubscriptionDialog({
  item,
  open,
  onOpenChange,
  ...rest
}: CancelSubscriptionDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {item && (
          <>
            <DialogHeader>
              <DialogTitle>Cancelar assinatura?</DialogTitle>
              <DialogDescription>
                {item.client.name}, {clubTitle(item.club.name)}
              </DialogDescription>
            </DialogHeader>
            <CancelLoader
              item={item}
              onDone={() => onOpenChange(false)}
              {...rest}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

type CancelBodyProps = Pick<
  CancelSubscriptionDialogProps,
  "methods" | "timeZone"
> & { item: ClubSubscription; onDone: () => void };

type Loaded =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "done"; preview: ClubCancelPreview };

// A prévia é buscada ao abrir: depende dos horários e pagamentos de agora.
function CancelLoader(props: CancelBodyProps) {
  const [loaded, setLoaded] = useState<Loaded>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const { id } = props.item;

  useEffect(() => {
    let cancelled = false;
    getClubCancelPreviewAction(id).then((result) => {
      if (cancelled) return;
      setLoaded(
        result.ok
          ? { status: "done", preview: result.preview }
          : { status: "error", message: result.message },
      );
    });
    return () => {
      cancelled = true;
    };
  }, [id, attempt]);

  if (loaded.status === "done") {
    return <CancelForm {...props} preview={loaded.preview} />;
  }
  if (loaded.status === "loading") {
    return (
      <div className="space-y-2" aria-busy="true">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <p role="alert" className="text-destructive">
        {loaded.message}
      </p>
      <Button
        variant="outline"
        onClick={() => {
          setLoaded({ status: "loading" });
          setAttempt((current) => current + 1);
        }}
      >
        <RotateCcw aria-hidden="true" />
        Tentar de novo
      </Button>
    </div>
  );
}

function CancelForm({
  item,
  preview,
  methods,
  timeZone,
  onDone,
}: CancelBodyProps & { preview: ClubCancelPreview }) {
  const { refund } = preview;
  // Centavos, só dígitos; começa no valor sugerido.
  const [amount, setAmount] = useState(() =>
    Number(refund?.suggested) > 0
      ? String(toCents(refund?.suggested ?? "0"))
      : "",
  );
  const [methodId, setMethodId] = useState("");
  const [errors, setErrors] = useState<{ refund?: string; method?: string }>(
    {},
  );
  const [pending, startTransition] = useTransition();

  const refundCents = refund ? Number(amount) : 0;
  const { lastDay, uncoveredAppointments } = cancelOutcome(
    preview,
    refundCents,
  );

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = {
      refund: refund ? refundError(refundCents, refund.paid) : undefined,
      method:
        refundCents > 0 && !methodId ? "Escolha como devolveu." : undefined,
    };
    setErrors(found);
    if (found.refund || found.method) return;
    startTransition(async () => {
      const result = await cancelClubSubscriptionAction(
        item.id,
        refundCents > 0
          ? { refundAmount: refundCents / 100, paymentMethodId: methodId }
          : { refundAmount: null },
      );
      if (result.ok) {
        toast.success("Assinatura cancelada.", {
          description: item.client.name,
        });
        onDone();
        return;
      }
      toast.error("A assinatura não foi cancelada.", {
        description: result.message,
      });
    });
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <p role="status">
        {item.openPayment ? (
          <>
            Sem o pagamento, termina em{" "}
            <strong>{formatDateOnly(lastDay)}</strong>.
          </>
        ) : (
          <>
            Dá para usar até <strong>{formatDateOnly(lastDay)}</strong>.
            {!refund && " O mês já pago não é devolvido."}
          </>
        )}
      </p>

      {refund && (
        <RefundFields
          refund={refund}
          amount={amount}
          onAmountChange={(digits) => {
            setAmount(digits);
            setErrors({});
          }}
          amountError={errors.refund}
          methods={methods}
          methodId={methodId}
          onMethodChange={(next) => {
            setMethodId(next);
            setErrors({});
          }}
          methodError={errors.method}
        />
      )}

      <UncoveredList appointments={uncoveredAppointments} timeZone={timeZone} />

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={onDone}
        >
          <ArrowLeft aria-hidden="true" />
          Voltar
        </Button>
        <Button type="submit" variant="destructive" disabled={pending}>
          <Ban aria-hidden="true" />
          {pending ? "Cancelando…" : "Cancelar assinatura"}
        </Button>
      </DialogFooter>
    </form>
  );
}
