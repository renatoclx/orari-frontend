import {
  CalendarClock,
  CheckCheck,
  Crown,
  HandCoins,
  TriangleAlert,
  UserMinus,
  UserPlus,
  UserX,
} from "lucide-react";
import {
  chargesText,
  inUse,
  outOfUseText,
  visitsPerSubscriberText,
} from "@/components/club/overview/overview-text";
import {
  SummaryCardContent as Card,
  summaryCardClass as cardClass,
} from "@/components/shared/SummaryCard";
import type { ClubOverview } from "@/types/club";
import { formatPrice } from "@/utils/format";

const gridClass = "grid grid-cols-2 gap-3 lg:grid-cols-4";

/** O que aconteceu no período escolhido. */
export function ClubPeriodCards({
  title,
  period,
}: {
  title: string;
  period: ClubOverview["period"];
}) {
  return (
    <section className="space-y-3">
      <h2 className="font-semibold tabular-nums">{title}</h2>
      <div className={gridClass}>
        <div className={cardClass}>
          <Card
            icon={HandCoins}
            label="Recebido"
            value={formatPrice(period.received)}
            detail="Mensal e adiantado"
            tone="positive"
          />
        </div>
        <div className={cardClass}>
          <Card
            icon={CheckCheck}
            label="Visitas"
            value={period.visits}
            detail={visitsPerSubscriberText(period.visitsPerSubscriber)}
            tone="neutral"
          />
        </div>
        <div className={cardClass}>
          <Card
            icon={UserPlus}
            label="Entraram"
            value={period.newSubscribers}
            detail="Novos assinantes"
            tone="neutral"
          />
        </div>
        <div className={cardClass}>
          <Card
            icon={UserMinus}
            label="Cancelaram"
            value={period.cancelled}
            detail="Assinaturas"
            // Vermelho só quando há cancelamento.
            tone={period.cancelled > 0 ? "negative" : "neutral"}
          />
        </div>
      </div>
    </section>
  );
}

/** A situação de agora: não muda com o período. */
export function ClubTodayCards({ today }: { today: ClubOverview["today"] }) {
  return (
    <section className="space-y-3">
      <h2 className="font-semibold">Como está agora</h2>
      <div className={gridClass}>
        <div className={cardClass}>
          <Card
            icon={Crown}
            label="Usando o clube"
            value={inUse(today.subscribers)}
            detail={outOfUseText(today.subscribers)}
            tone="neutral"
          />
        </div>
        <div className={cardClass}>
          <Card
            icon={CalendarClock}
            label="A receber"
            value={formatPrice(today.receivable.amount)}
            detail={chargesText(today.receivable.count)}
            tone="neutral"
          />
        </div>
        <div className={cardClass}>
          <Card
            icon={TriangleAlert}
            label="Em atraso"
            value={formatPrice(today.overdue.amount)}
            detail={
              today.overdue.count > 0
                ? chargesText(today.overdue.count)
                : "Ninguém devendo"
            }
            tone={today.overdue.count > 0 ? "negative" : "neutral"}
          />
        </div>
        <div className={cardClass}>
          <Card
            icon={UserX}
            label="Sumindo"
            value={today.away}
            detail="Sem vir há 30 dias"
            tone={today.away > 0 ? "negative" : "neutral"}
          />
        </div>
      </div>
    </section>
  );
}
