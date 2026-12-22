"use client";

import { X } from "lucide-react";
import {
  balanceText,
  clubTitle,
  daysText,
  priceText,
  SUBSCRIPTION_STATUS,
  weekDaysText,
} from "@/components/club/club-text";
import { ClubSubscriptionBadge } from "@/components/club/ClubSubscriptionBadge";
import { EmptyValue } from "@/components/shared/EmptyValue";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ClubBenefitBalance, ClubSubscription } from "@/types/club";
import { formatDateOnly } from "@/utils/format";

type SubscriptionDetailsDialogProps = {
  item: ClubSubscription | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  toleranceDays: number;
};

// "2 feitos, 1 marcado"

function usageText({ used, scheduled }: ClubBenefitBalance): string {
  return `${used} ${used === 1 ? "feito" : "feitos"}, ${scheduled} ${
    scheduled === 1 ? "marcado" : "marcados"
  }`;
}

function DateRow({ label, value }: { label: string; value: string | null }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="tabular-nums">
        <EmptyValue>{value && formatDateOnly(value)}</EmptyValue>
      </dd>
    </>
  );
}

/** Tudo da assinatura: situação explicada, saldo por benefício e datas. */
export function SubscriptionDetailsDialog({
  item,
  open,
  onOpenChange,
  toleranceDays,
}: SubscriptionDetailsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {item && (
          <>
            <DialogHeader>
              <DialogTitle>{item.client.name}</DialogTitle>
              <DialogDescription>
                {clubTitle(item.club.name)}, {priceText(item)}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-1.5 rounded-control bg-muted px-3 py-2">
              <ClubSubscriptionBadge status={item.status} />
              <p>
                {SUBSCRIPTION_STATUS[item.status].description}
                {item.status === "LATE" &&
                  ` Suspende após ${daysText(toleranceDays)} de atraso.`}
                {item.endsSoon && " Está acabando e não renova sozinha."}
              </p>
            </div>

            {item.balances.length > 0 && (
              <section className="space-y-2">
                <h3 className="font-semibold">Ainda tem</h3>
                <ul className="divide-y divide-border rounded-control border border-border">
                  {item.balances.map((balance) => (
                    <li key={balance.benefitId} className="px-3 py-2">
                      <p className="font-medium">{balance.label}</p>
                      <p className="text-muted-foreground tabular-nums">
                        {balanceText(balance)}, {usageText(balance)}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
              <dt className="text-muted-foreground">Dias</dt>
              <dd>{weekDaysText(item.weekDays)}</dd>
              <DateRow label="Início" value={item.startDate} />
              {/* No último mês do prazo não há outra renovação do saldo. */}
              {item.renewsOn &&
                (!item.endDate || item.renewsOn <= item.endDate) && (
                  <DateRow label="Renova em" value={item.renewsOn} />
                )}
              {item.endDate && (
                <DateRow label="Vale até" value={item.endDate} />
              )}
              {item.suspendedSince && (
                <DateRow label="Suspensa desde" value={item.suspendedSince} />
              )}
              {item.pendingChange && (
                <DateRow
                  label={`Troca para ${item.pendingChange.clubName}`}
                  value={item.pendingChange.validFrom}
                />
              )}
            </dl>
            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                <X aria-hidden="true" />
                Fechar
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
