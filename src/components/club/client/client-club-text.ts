import { shortDate } from "@/components/club/club-text";
import type {
  ClientClubPayment,
  ClientClubVisit,
  ClubSubscription,
} from "@/types/club";

/** "2026-12" → "dez" */
export function monthLabel(month: string): string {
  return new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" })
    .format(new Date(`${month}-01T00:00:00Z`))
    .replace(".", "");
}

/** "A cada 12 dias"; com menos de duas visitas ainda não há intervalo. */
export function intervalText(days: number | null): string | null {
  if (days === null) return null;
  const rounded = Math.max(1, Math.round(days));
  return rounded === 1 ? "Todo dia" : `A cada ${rounded} dias`;
}

/** O que foge do normal na visita: liberada sem cobrar ou falta não descontada. */
export function visitNote(
  visit: Pick<ClientClubVisit, "releasedBy" | "returnedAt">,
): string | null {
  if (visit.returnedAt) return "Falta não descontada";
  return visit.releasedBy
    ? `Liberado sem cobrar por ${visit.releasedBy.name}`
    : null;
}

/** "22/12 a 21/01", ou nada no adiantado que ainda não começou. */
export function paymentPeriod(
  payment: Pick<ClientClubPayment, "periodStart" | "periodEnd">,
): string | null {
  return payment.periodStart && payment.periodEnd
    ? `${shortDate(payment.periodStart)} a ${shortDate(payment.periodEnd)}`
    : null;
}

/** "Mensalidade" ou "12 meses adiantado". */
export const paymentKind = (
  payment: Pick<ClientClubPayment, "billing" | "months">,
): string =>
  payment.billing === "MONTHLY"
    ? "Mensalidade"
    : `${payment.months} meses adiantado`;

/** Venceu e ninguém pagou. O dia do vencimento ainda não é atraso. */
export const isPaymentOverdue = (
  payment: Pick<ClientClubPayment, "status" | "dueDate">,
  today: string,
): boolean =>
  payment.status === "PENDING" &&
  payment.dueDate !== null &&
  payment.dueDate.slice(0, 10) < today;

/** Suspensa, à espera do pagamento ou encerrada: o que sobrou não dá para usar. */
export const showsBalance = ({
  status,
  balances,
}: Pick<ClubSubscription, "status" | "balances">): boolean =>
  balances.length > 0 &&
  (status === "ACTIVE" || status === "LATE" || status === "ENDING");
