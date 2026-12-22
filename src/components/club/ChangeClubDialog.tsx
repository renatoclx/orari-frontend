"use client";

import { useRef, useState, useTransition } from "react";
import { Replace, TriangleAlert, X } from "lucide-react";
import { toast } from "sonner";
import {
  changeClubSubscriptionAction,
  previewClubChangeAction,
  type ClubChangePreviewResult,
} from "@/app/(admin)/club-actions";
import { ChoiceList } from "@/components/club/ChoiceList";
import {
  changeLabel,
  clubTitle,
  priceText,
  upfrontTotal,
} from "@/components/club/club-text";
import { ClubPriceFields } from "@/components/club/ClubPriceFields";
import { UncoveredList } from "@/components/club/UncoveredList";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Club, ClubChangeInput, ClubSubscription } from "@/types/club";
import { formatDateOnly, formatPrice } from "@/utils/format";

type ChangeClubDialogProps = {
  item: ClubSubscription | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Clubes ativos. */
  clubs: Club[];
  timeZone: string;
};

/** Trocar o clube (ou a forma de pagar) de um assinante. */
export function ChangeClubDialog({
  item,
  open,
  onOpenChange,
  ...rest
}: ChangeClubDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {item && (
          <ChangeForm
            item={item}
            onDone={() => onOpenChange(false)}
            {...rest}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function ChangeForm({
  item,
  clubs,
  timeZone,
  onDone,
}: {
  item: ClubSubscription;
  clubs: Club[];
  timeZone: string;
  onDone: () => void;
}) {
  const [values, setValues] = useState<ClubChangeInput>({
    clubId: "",
    priceId: "",
    when: "RENEWAL",
  });
  const [errors, setErrors] = useState<{ club?: string; price?: string }>({});
  const [preview, setPreview] = useState<ClubChangePreviewResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [pending, startTransition] = useTransition();
  const request = useRef(0);

  const upfront = item.billing === "UPFRONT";
  const renewal = upfront ? item.endDate : item.renewsOn;
  const now = values.when === "NOW";
  const price = clubs
    .find((club) => club.id === values.clubId)
    ?.prices.find((option) => option.id === values.priceId);

  // Toda escolha refaz a prévia: os horários que saem do clube mudam com ela.
  async function change(patch: Partial<ClubChangeInput>) {
    const next = { ...values, ...patch };
    const current = ++request.current;
    setValues(next);
    setErrors({});
    setPreview(null);
    setLoading(Boolean(next.priceId));
    if (!next.priceId) return;
    const result = await previewClubChangeAction(item.id, next);
    // Resposta de uma escolha anterior: ignora.
    if (current !== request.current) return;
    setPreview(result);
    setLoading(false);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = {
      club: values.clubId ? undefined : "Escolha o clube.",
      price:
        values.clubId && !values.priceId
          ? "Escolha a forma de pagar."
          : undefined,
    };
    setErrors(found);
    if (found.club || found.price) return;
    startTransition(async () => {
      const result = await changeClubSubscriptionAction(item.id, values);
      if (result.ok) {
        toast.success(now ? "Clube trocado." : "Troca marcada.", {
          description: item.client.name,
        });
        onDone();
        return;
      }
      toast.error("O clube não foi trocado.", {
        description: result.message,
      });
    });
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>{changeLabel(item)}</DialogTitle>
        <DialogDescription>
          {item.client.name}, {clubTitle(item.club.name)}, {priceText(item)}
        </DialogDescription>
      </DialogHeader>
      {item.pendingChange && (
        <p className="rounded-control bg-muted px-3 py-2">
          A troca já marcada para o {clubTitle(item.pendingChange.clubName)}{" "}
          será desfeita.
        </p>
      )}

      <ClubPriceFields
        idPrefix="change"
        clubs={clubs}
        clubId={values.clubId}
        priceId={values.priceId}
        onChange={change}
        errors={errors}
        current={item}
      />

      <div className="space-y-2">
        <p className="font-medium">Quando</p>
        <ChoiceList
          id="change-when"
          label="Quando"
          value={values.when}
          onValueChange={(next) =>
            change({ when: next as ClubChangeInput["when"] })
          }
          options={[
            {
              value: "RENEWAL",
              title: upfront
                ? "Quando acabar o prazo já pago"
                : "Na próxima renovação",
              description: renewal
                ? `${upfront ? "O prazo vai até" : "Renova em"} ${formatDateOnly(renewal)}`
                : undefined,
            },
            {
              value: "NOW",
              title: "Agora",
              disabled: upfront,
              description: upfront
                ? "Só depois do prazo já pago."
                : "Começa um mês novo hoje.",
            },
          ]}
        />
      </div>

      {now && (
        <p
          role="status"
          className="flex items-start gap-2 rounded-control border border-border bg-muted px-3 py-2"
        >
          <TriangleAlert
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>
            O cliente paga o mês novo inteiro
            {price &&
              ` (${formatPrice(price.billing === "MONTHLY" ? price.monthlyPrice : upfrontTotal(price))})`}{" "}
            e perde o que não usou do atual.
          </span>
        </p>
      )}

      {loading && (
        <p role="status" className="text-muted-foreground">
          Conferindo a agenda…
        </p>
      )}
      {preview &&
        (preview.ok ? (
          preview.preview.uncoveredAppointments.length > 0 ? (
            <UncoveredList
              appointments={preview.preview.uncoveredAppointments}
              timeZone={timeZone}
            />
          ) : (
            <p className="text-muted-foreground">
              Os horários já marcados continuam no clube.
            </p>
          )
        ) : (
          <p role="alert" className="text-destructive">
            {preview.message}
          </p>
        ))}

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
        {/* Espera a prévia: ninguém confirma sem ver os horários que saem. */}
        <Button
          type="submit"
          disabled={pending || loading || preview?.ok === false}
        >
          <Replace aria-hidden="true" />
          {pending ? "Salvando…" : now ? "Trocar agora" : "Marcar troca"}
        </Button>
      </DialogFooter>
    </form>
  );
}
