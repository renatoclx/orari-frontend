import { CalendarCog, ListChecks } from "lucide-react";
import { BILLING_LABEL } from "@/components/client-plans/client-plan-status";
import { formatPercent } from "@/components/plans/plan-pricing";
import { describeSchedule } from "@/components/recurrences/recurrence-schedule";
import { EmptyValue } from "@/components/shared/EmptyValue";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ClientPlanItem, ClientPlanSchedule } from "@/types/client-plan";
import type { PaymentItem } from "@/types/payment";
import { formatDateOnly, formatPrice } from "@/utils/format";
import { cn } from "cn";

// Partes de exibição da contratação, usadas na página de detalhes e no diálogo
// aberto pela agenda.

const headerClass =
  "border-b border-border px-4 py-3 font-medium text-muted-foreground";

/** Dados e valores congelados da contratação. */

// Os dias da agenda; na "a combinar" ativa, também o uso da semana atual, quando
// a consulta o traz (ex.: "A combinar · 2× por semana · nesta semana: 1 de 2").
function scheduleLabel(schedule: ClientPlanSchedule): string {
  const label = describeSchedule(schedule);
  return schedule.isActive &&
    schedule.weeklyQuota &&
    typeof schedule.weekUsed === "number"
    ? `${label} · nesta semana: ${schedule.weekUsed} de ${schedule.weeklyQuota}`
    : label;
}

const day = (value?: string | null) => value?.slice(0, 10);

/**
 * Agendas na ordem de leitura: as ativas primeiro, depois as encerradas pela
 * alteração da agenda. A que terminou antes de começar (alterada no mesmo dia)
 * nunca valeu e não aparece.
 */
function visibleSchedules(schedules: ClientPlanSchedule[]) {
  return schedules
    .filter((schedule) => {
      const start = day(schedule.startDate);
      const end = day(schedule.endDate);
      return !(start && end && end < start);
    })
    .sort((a, b) => Number(b.isActive) - Number(a.isActive));
}

export function ClientPlanInfo({ item }: { item: ClientPlanItem }) {
  const rows: [string, React.ReactNode][] = [
    ["Cliente", item.client.name],
    ["Plano", item.plan.name],
    [
      "Período",
      // Na troca de plano, o período encurta: os meses contratados não valem mais.
      `${formatDateOnly(item.startDate)} a ${formatDateOnly(item.endDate)}${item.replacedById ? "" : ` (${item.months} ${item.months === 1 ? "mês" : "meses"})`}`,
    ],
    ["Modalidade", BILLING_LABEL[item.billingType]],
    [
      "Valor mensal",
      `${formatPrice(item.monthlyAmount)} (desconto de ${formatPercent(item.discountPercent)})`,
    ],
    item.billingType === "MONTHLY"
      ? [
          "Total",
          `${item.months} × ${formatPrice(Number(item.totalAmount) / item.months)} = ${formatPrice(item.totalAmount)}`,
        ]
      : ["Total", `${formatPrice(item.totalAmount)} à vista`],
    [
      item.billingType === "MONTHLY" ? "Primeiro vencimento" : "Vencimento",
      item.firstDueDate && formatDateOnly(item.firstDueDate),
    ],
  ];
  if (item.cancelledAt) {
    rows.push(["Cancelada em", formatDateOnly(item.cancelledAt)]);
  }

  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="tabular-nums">
            <EmptyValue>{value}</EmptyValue>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Agendas por serviço, com o botão de ver as sessões (em diálogo). */
export function ClientPlanSchedules({
  item,
  onViewSessions,
  onChangeSchedule,
}: {
  item: ClientPlanItem;
  onViewSessions: (recurrenceId: string) => void;
  /** "Alterar agenda" (só na contratação vigente, para o ADMIN). */
  onChangeSchedule?: (schedule: ClientPlanSchedule) => void;
}) {
  // Alterar agenda: só nas agendas ativas, quando a tela oferece.
  const changeButton = (schedule: ClientPlanSchedule, compact: boolean) =>
    canChange &&
    schedule.isActive && (
      <Button
        type="button"
        variant="outline"
        size={compact ? "icon" : "default"}
        aria-label={
          compact ? `Alterar agenda de ${schedule.service.name}` : undefined
        }
        onClick={() => onChangeSchedule?.(schedule)}
      >
        <CalendarCog aria-hidden="true" />
        {!compact && "Alterar agenda"}
      </Button>
    );
  // Agenda encerrada (dias passados para a combinar, ou cota alterada): só consulta.
  const ended = (schedule: ClientPlanSchedule) =>
    !schedule.isActive &&
    !item.cancelledAt && (
      <>
        {" · encerrada"}
        {schedule.endDate &&
          ` em ${formatDateOnly(`${day(schedule.endDate)}T00:00:00Z`)}`}
      </>
    );
  // A contratação trocada não muda mais a agenda.
  const canChange = onChangeSchedule && !item.replacedById;

  return (
    <>
      {/* Celular: um cartão por agenda, sem rolagem lateral; a tabela vem do md. */}
      <ul className="divide-y divide-border md:hidden">
        {visibleSchedules(item.schedules).map((schedule) => (
          <li
            key={schedule.id}
            className={cn(
              "flex items-center justify-between gap-2 p-4",
              !schedule.isActive && "text-muted-foreground",
            )}
          >
            <div className="min-w-0 space-y-0.5 text-sm">
              <p className="font-medium">{schedule.service.name}</p>
              <p className="text-muted-foreground">
                com {schedule.professional.name}
              </p>
              <p>
                {scheduleLabel(schedule)}
                {ended(schedule)}
              </p>
            </div>
            <div className="flex shrink-0 gap-1">
              {changeButton(schedule, true)}
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={`Ver sessões de ${schedule.service.name}`}
                onClick={() => onViewSessions(schedule.id)}
              >
                <ListChecks aria-hidden="true" />
              </Button>
            </div>
          </li>
        ))}
      </ul>

      <table className="hidden w-full text-left text-sm md:table">
        <thead>
          <tr>
            {["Serviço", "Profissional", "Dias e horários", "Ações"].map(
              (title) => (
                <th key={title} scope="col" className={headerClass}>
                  {/* A última coluna só tem botões: o título fica para leitor de tela. */}
                  {title === "Ações" ? (
                    <span className="sr-only">{title}</span>
                  ) : (
                    title
                  )}
                </th>
              ),
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {visibleSchedules(item.schedules).map((schedule) => (
            <tr
              key={schedule.id}
              className={cn(!schedule.isActive && "text-muted-foreground")}
            >
              <td className="px-4 py-3 font-medium">{schedule.service.name}</td>
              <td className="px-4 py-3">{schedule.professional.name}</td>
              <td className="px-4 py-3">
                {scheduleLabel(schedule)}
                {ended(schedule)}
              </td>
              <td className="px-4 py-2 text-right">
                <div className="flex justify-end gap-2">
                  {changeButton(schedule, false)}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onViewSessions(schedule.id)}
                  >
                    <ListChecks aria-hidden="true" />
                    Ver sessões
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

// Situação do pagamento: pendente com vencimento passado consta como atrasado.
// `feminine`: concorda com "parcela" (Paga, Atrasada, Cancelada).
export function PaymentBadge({
  payment,
  feminine = true,
}: {
  payment: Pick<PaymentItem, "status" | "isOverdue">;
  feminine?: boolean;
}) {
  const end = feminine ? "a" : "o";
  if (payment.status === "PAID") {
    return <Badge variant="success">Pag{end}</Badge>;
  }
  if (payment.status === "CANCELLED") {
    return <Badge variant="secondary">Cancelad{end}</Badge>;
  }
  return payment.isOverdue ? (
    <Badge variant="destructive">Atrasad{end}</Badge>
  ) : (
    <Badge variant="outline">Pendente</Badge>
  );
}

/** Parcelas (só leitura; a baixa é feita no Financeiro). */
export function ClientPlanPayments({ payments }: { payments: PaymentItem[] }) {
  if (payments.length === 0) {
    return (
      <p className="p-6 text-center text-sm text-muted-foreground">
        Nenhum pagamento gerado.
      </p>
    );
  }
  return (
    <>
      {/* Celular: um cartão por parcela, sem rolagem lateral; a tabela vem do md. */}
      <ul className="divide-y divide-border md:hidden">
        {payments.map((payment, index) => (
          <li
            key={payment.id}
            className="flex items-center justify-between gap-2 p-4"
          >
            <div className="space-y-0.5 text-sm tabular-nums">
              <p className="font-medium">
                Parcela {index + 1} de {payments.length}
              </p>
              <p className="text-muted-foreground">
                Vence em{" "}
                <EmptyValue>
                  {payment.dueDate && formatDateOnly(payment.dueDate)}
                </EmptyValue>{" "}
                · {formatPrice(payment.amount)}
              </p>
            </div>
            <PaymentBadge payment={payment} />
          </li>
        ))}
      </ul>

      <table className="hidden w-full text-left text-sm md:table">
        <thead>
          <tr>
            {["Parcela", "Vencimento", "Valor", "Situação"].map((title) => (
              <th key={title} scope="col" className={headerClass}>
                {title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {payments.map((payment, index) => (
            <tr key={payment.id} className="tabular-nums">
              <td className="px-4 py-3">
                {index + 1} de {payments.length}
              </td>
              <td className="px-4 py-3">
                <EmptyValue>
                  {payment.dueDate && formatDateOnly(payment.dueDate)}
                </EmptyValue>
              </td>
              <td className="px-4 py-3">{formatPrice(payment.amount)}</td>
              <td className="px-4 py-3">
                <PaymentBadge payment={payment} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
