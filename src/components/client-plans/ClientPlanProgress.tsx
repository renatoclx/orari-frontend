import { CalendarCheck, CalendarClock, HandCoins } from "lucide-react";
import { shortDayLabel } from "@/components/recurrences/recurrence-schedule";
import type { ClientPlanProgress as Progress } from "@/types/client-plan";
import type { PaymentItem } from "@/types/payment";
import { toDateString, toTimeString } from "@/utils/time";
import { cn } from "cn";

type ClientPlanProgressProps = {
  progress: Progress;
  payments: PaymentItem[];
  timeZone: string;
};

/**
 * Resumo do andamento no topo do detalhe: sessões realizadas, parcelas pagas e
 * a próxima aula. Responde "como está este aluno?" sem abrir as sessões.
 */
export function ClientPlanProgress({
  progress,
  payments,
  timeZone,
}: ClientPlanProgressProps) {
  // Parcelas canceladas (contratação cancelada) não contam.
  const due = payments.filter((payment) => payment.status !== "CANCELLED");
  const paid = due.filter((payment) => payment.status === "PAID").length;
  const overdue = due.filter(
    (payment) => payment.status === "PENDING" && payment.isOverdue,
  ).length;

  const next = progress.nextAt
    ? `${shortDayLabel(toDateString(new Date(progress.nextAt), timeZone))} às ${toTimeString(progress.nextAt, timeZone)}`
    : null;

  return (
    <section
      aria-label="Andamento da contratação"
      className="grid gap-4 sm:grid-cols-3"
    >
      <Tile
        icon={CalendarCheck}
        label="Sessões realizadas"
        value={`${progress.completed} de ${progress.total}`}
        detail={
          progress.noShows > 0
            ? `${progress.noShows} ${progress.noShows === 1 ? "falta" : "faltas"}`
            : "Nenhuma falta"
        }
      />
      <Tile
        icon={HandCoins}
        label="Parcelas pagas"
        value={`${paid} de ${due.length}`}
        detail={
          overdue > 0
            ? `${overdue} ${overdue === 1 ? "atrasada" : "atrasadas"}`
            : "Nenhuma atrasada"
        }
        alert={overdue > 0}
      />
      <Tile
        icon={CalendarClock}
        label="Próxima sessão"
        value={next ?? "--"}
        detail={next ? "Agendada" : "Nenhuma sessão agendada"}
      />
    </section>
  );
}

function Tile({
  icon: Icon,
  label,
  value,
  detail,
  alert = false,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  label: string;
  value: string;
  detail: string;
  /** Destaca o detalhe em vermelho (ex.: parcela atrasada). */
  alert?: boolean;
}) {
  return (
    <div className="flex items-start gap-3 rounded-card border border-border bg-card p-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted">
        <Icon className="size-5 text-muted-foreground" aria-hidden />
      </span>
      <div className="min-w-0 space-y-0.5">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-lg font-semibold tabular-nums first-letter:uppercase">
          {value}
        </p>
        <p
          className={cn(
            "text-sm",
            alert
              ? "text-destructive dark:text-red-400"
              : "text-muted-foreground",
          )}
        >
          {detail}
        </p>
      </div>
    </div>
  );
}
