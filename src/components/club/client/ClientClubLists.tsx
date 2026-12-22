import { APPOINTMENT_STATUS } from "@/components/agenda/appointment-status";
import { PaymentBadge } from "@/components/client-plans/ClientPlanParts";
import {
  isPaymentOverdue,
  paymentKind,
  paymentPeriod,
  visitNote,
} from "@/components/club/client/client-club-text";
import { EmptyValue } from "@/components/shared/EmptyValue";
import { ListCard } from "@/components/shared/ListCard";
import type { ClientClubPayment, ClientClubVisit } from "@/types/club";
import { formatDateOnly, formatPrice } from "@/utils/format";
import { toDateString, toTimeString } from "@/utils/time";

const Title = ({ children }: { children: string }) => (
  <h2 className="border-b border-border px-4 py-3 font-semibold">{children}</h2>
);

const dayOf = (instant: string, timeZone: string) =>
  formatDateOnly(toDateString(new Date(instant), timeZone));

function VisitStatus({ visit }: { visit: ClientClubVisit }) {
  const { label, icon: Icon } = APPOINTMENT_STATUS[visit.status];
  const note = visitNote(visit);
  return (
    <>
      <span className="flex items-center gap-1.5">
        <Icon
          className="size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        {label}
      </span>
      {note && (
        <span className="block text-xs text-muted-foreground">{note}</span>
      )}
    </>
  );
}

/** Atendimentos marcados pelo clube, do mais recente ao mais antigo. */
export function ClientClubVisits({
  visits,
  timeZone,
  footer,
}: {
  visits: ClientClubVisit[];
  timeZone: string;
  footer: React.ReactNode;
}) {
  const when = ({ startAt }: ClientClubVisit) =>
    `${dayOf(startAt, timeZone)} às ${toTimeString(startAt, timeZone)}`;
  return (
    <ListCard
      toolbar={<Title>Visitas pelo clube</Title>}
      scrollLabel="Visitas pelo clube"
      columns={["Data", "Serviço", "Profissional", "Situação"]}
      emptyMessage={
        visits.length > 0 ? undefined : "Nenhum horário pelo clube ainda."
      }
      rows={visits.map((visit) => (
        <tr key={visit.appointmentId} className="tabular-nums">
          <td className="px-4 py-3 whitespace-nowrap">{when(visit)}</td>
          <td className="px-4 py-3">{visit.service.name}</td>
          <td className="px-4 py-3">{visit.professional.name}</td>
          <td className="px-4 py-3">
            <VisitStatus visit={visit} />
          </td>
        </tr>
      ))}
      cards={visits.map((visit) => (
        <li
          key={visit.appointmentId}
          className="space-y-1 p-4 text-sm tabular-nums"
        >
          <p className="font-medium">{when(visit)}</p>
          <p className="text-muted-foreground">
            {visit.service.name} com {visit.professional.name}
          </p>
          <VisitStatus visit={visit} />
        </li>
      ))}
      footer={footer}
    />
  );
}

/** Mensalidades e adiantados (só leitura; receber fica em Assinantes). */
export function ClientClubPayments({
  payments,
  today,
  timeZone,
  footer,
}: {
  payments: ClientClubPayment[];
  today: string;
  timeZone: string;
  footer: React.ReactNode;
}) {
  const badge = (payment: ClientClubPayment) => (
    <PaymentBadge
      payment={{
        status: payment.status,
        isOverdue: isPaymentOverdue(payment, today),
      }}
      feminine={payment.billing === "MONTHLY"}
    />
  );
  const paidOn = ({ paidAt }: ClientClubPayment) =>
    paidAt && dayOf(paidAt, timeZone);
  const dueOn = ({ dueDate }: ClientClubPayment) =>
    dueDate && formatDateOnly(dueDate);

  return (
    <ListCard
      toolbar={<Title>Pagamentos do clube</Title>}
      scrollLabel="Pagamentos do clube"
      columns={[
        "Clube",
        "Cobrança",
        "Período",
        "Vencimento",
        "Pago em",
        "Valor",
        "Situação",
      ]}
      emptyMessage={
        payments.length > 0 ? undefined : "Nenhuma cobrança do clube ainda."
      }
      rows={payments.map((payment) => (
        <tr key={payment.id} className="tabular-nums">
          <td className="px-4 py-3">{payment.clubName}</td>
          <td className="px-4 py-3">{paymentKind(payment)}</td>
          <td className="px-4 py-3 whitespace-nowrap">
            <EmptyValue>{paymentPeriod(payment)}</EmptyValue>
          </td>
          <td className="px-4 py-3">
            <EmptyValue>{dueOn(payment)}</EmptyValue>
          </td>
          <td className="px-4 py-3">
            <EmptyValue>{paidOn(payment)}</EmptyValue>
          </td>
          <td className="px-4 py-3 whitespace-nowrap">
            {formatPrice(payment.amount)}
          </td>
          <td className="px-4 py-3">{badge(payment)}</td>
        </tr>
      ))}
      cards={payments.map((payment) => (
        <li key={payment.id} className="space-y-1 p-4 text-sm">
          <div className="flex items-center justify-between gap-3">
            <p className="font-medium">{paymentKind(payment)}</p>
            {badge(payment)}
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 tabular-nums">
            <dt className="text-muted-foreground">Valor</dt>
            <dd>{formatPrice(payment.amount)}</dd>
            <dt className="text-muted-foreground">Clube</dt>
            <dd>{payment.clubName}</dd>
            {paymentPeriod(payment) && (
              <>
                <dt className="text-muted-foreground">Período</dt>
                <dd>{paymentPeriod(payment)}</dd>
              </>
            )}
            {(paidOn(payment) || dueOn(payment)) && (
              <>
                <dt className="text-muted-foreground">
                  {payment.paidAt ? "Pago em" : "Vencimento"}
                </dt>
                <dd>{paidOn(payment) || dueOn(payment)}</dd>
              </>
            )}
          </dl>
        </li>
      ))}
      footer={footer}
    />
  );
}
