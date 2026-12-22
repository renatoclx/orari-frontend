import Link from "next/link";
import { Crown } from "lucide-react";
import {
  balanceText,
  clubTitle,
  priceText,
  renewalText,
  SUBSCRIPTION_STATUS,
  weekDaysText,
} from "@/components/club/club-text";
import {
  intervalText,
  monthLabel,
  showsBalance,
} from "@/components/club/client/client-club-text";
import { ClubSubscriptionBadge } from "@/components/club/ClubSubscriptionBadge";
import { EmptyValue } from "@/components/shared/EmptyValue";
import { Button } from "@/components/ui/button";
import type { ClientClub, ClubSubscription } from "@/types/club";
import { formatDateOnly } from "@/utils/format";
import { toDateString } from "@/utils/time";

const cardClass = "space-y-4 rounded-card border border-border bg-card p-4";
const listClass = "grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm";

/** O clube do cliente: situação e o que ainda tem. */
export function ClientClubCard({
  subscription,
  clientName,
}: {
  subscription: ClubSubscription;
  clientName: string;
}) {
  const renewal = renewalText(subscription);
  return (
    <section className={cardClass}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-semibold">
              {clubTitle(subscription.club.name)}
            </h2>
            <ClubSubscriptionBadge status={subscription.status} />
          </div>
          <p className="text-sm text-muted-foreground tabular-nums">
            {priceText(subscription)}
          </p>
        </div>
        {/* Receber, trocar e cancelar ficam em Assinantes, num lugar só. */}
        <Button asChild variant="outline">
          <Link
            href={`/clube/assinantes?${new URLSearchParams({ q: clientName })}`}
          >
            <Crown aria-hidden="true" />
            Abrir em Assinantes
          </Link>
        </Button>
      </div>
      {/* Em dia não precisa de explicação. */}
      {subscription.status !== "ACTIVE" && (
        <p className="text-sm">
          {SUBSCRIPTION_STATUS[subscription.status].description}
        </p>
      )}
      <dl className={`${listClass} tabular-nums`}>
        {showsBalance(subscription) && (
          <>
            <dt className="text-muted-foreground">Ainda tem</dt>
            <dd>
              <ul className="space-y-0.5">
                {subscription.balances.map((balance) => (
                  <li key={balance.benefitId}>
                    {balance.label}: {balanceText(balance)}
                  </li>
                ))}
              </ul>
            </dd>
          </>
        )}
        <dt className="text-muted-foreground">Dias</dt>
        <dd>{weekDaysText(subscription.weekDays)}</dd>
        <dt className="text-muted-foreground">Entrou em</dt>
        <dd>{formatDateOnly(subscription.startDate)}</dd>
        {renewal && (
          <>
            <dt className="text-muted-foreground">Validade</dt>
            <dd>{renewal}</dd>
          </>
        )}
      </dl>
    </section>
  );
}

/** Com que frequência o cliente vem, somando todas as assinaturas dele. */
export function ClientClubAttendance({
  attendance,
  timeZone,
}: {
  attendance: ClientClub["attendance"];
  timeZone: string;
}) {
  const max = Math.max(1, ...attendance.byMonth.map(({ visits }) => visits));
  return (
    <section className={cardClass}>
      <h2 className="font-semibold">Frequência</h2>
      <div className="grid gap-6 sm:grid-cols-2">
        <dl className={`${listClass} content-start tabular-nums`}>
          <dt className="text-muted-foreground">Visitas</dt>
          <dd>{attendance.visits}</dd>
          <dt className="text-muted-foreground">Costuma vir</dt>
          <dd>
            <EmptyValue>
              {intervalText(attendance.averageIntervalDays)}
            </EmptyValue>
          </dd>
          <dt className="text-muted-foreground">Última visita</dt>
          <dd>
            <EmptyValue>
              {attendance.lastVisitAt &&
                formatDateOnly(
                  toDateString(new Date(attendance.lastVisitAt), timeZone),
                )}
            </EmptyValue>
          </dd>
          <dt className="text-muted-foreground">Faltas</dt>
          <dd>{attendance.noShows}</dd>
          <dt className="text-muted-foreground">Liberados sem cobrar</dt>
          <dd>{attendance.released}</dd>
        </dl>
        {/* O número está escrito em cada coluna: a barra só dá a proporção. */}
        <ol
          aria-label="Visitas por mês"
          className="grid auto-cols-fr grid-flow-col gap-2 text-center text-xs tabular-nums"
        >
          {attendance.byMonth.map(({ month, visits }) => (
            <li key={month} className="flex flex-col items-center gap-1">
              <span className="font-semibold">{visits}</span>
              <span
                className="flex h-20 w-full max-w-10 items-end"
                aria-hidden="true"
              >
                <span
                  className={`w-full rounded-t-sm ${visits > 0 ? "bg-chart-info" : "bg-muted"}`}
                  // O mês vazio tem só uma marca fina, para a coluna não sumir.
                  style={{
                    height: visits > 0 ? `${(visits / max) * 100}%` : 4,
                  }}
                />
              </span>
              <span className="text-muted-foreground">{monthLabel(month)}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
