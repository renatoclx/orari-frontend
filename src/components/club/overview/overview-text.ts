import { clubTitle } from "@/components/club/club-text";
import type { ClubOverview, ClubUsageByClub } from "@/types/club";
import { formatPrice } from "@/utils/format";

type Subscribers = ClubOverview["today"]["subscribers"];

/** Quem pode usar o clube agora: em dia, em atraso no prazo ou cancelado em uso. */
export const inUse = (subscribers: Subscribers): number =>
  subscribers.ACTIVE + subscribers.LATE + subscribers.ENDING;

/** "2 suspensos, 1 aguardando pagamento": quem ficou fora de `inUse`. */
export function outOfUseText({
  SUSPENDED,
  AWAITING_PAYMENT,
}: Subscribers): string {
  const parts = [
    SUSPENDED > 0 &&
      `${SUSPENDED} ${SUSPENDED === 1 ? "suspenso" : "suspensos"}`,
    AWAITING_PAYMENT > 0 && `${AWAITING_PAYMENT} aguardando pagamento`,
  ].filter(Boolean);
  return parts.join(", ") || "Nenhum suspenso";
}

/** "3 cobranças" / "1 cobrança" / "Nada em aberto". */
export function chargesText(count: number): string {
  if (count === 0) return "Nada em aberto";
  return `${count} ${count === 1 ? "cobrança" : "cobranças"}`;
}

/** "2,5 por assinante", ou nada quando não houve assinante no período. */
export function visitsPerSubscriberText(value: number | null): string {
  if (value === null) return "Nenhum assinante no período";
  return `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} por assinante`;
}

/** Avisos embaixo do Uso por clube: só o que muda a leitura dos números. */
export function usageNotes(club: ClubUsageByClub): {
  alert: string | null;
  missing: string | null;
} {
  const name = clubTitle(club.clubName);
  const count = club.visitsWithoutPrice;
  return {
    alert: club.commissionsAbovePaid
      ? `${name}: as comissões (${formatPrice(club.commissions)}) passaram do que os assinantes pagaram (${formatPrice(club.paid)}).`
      : null,
    missing:
      count > 0
        ? `${name}: ${count} ${count === 1 ? "visita ficou" : "visitas ficaram"} fora da conta, porque o serviço não tem preço.`
        : null,
  };
}
