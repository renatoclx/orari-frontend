import type {
  ClubCancelPreview,
  ClubPrice,
  ClubSubscription,
} from "@/types/club";

/** Tolerância de atraso aceita pela API, em dias. */
export const TOLERANCE_MAX = 30;

/** Erro do campo "dias de tolerância", ou nada quando vale. */
export function toleranceError(text: string): string | undefined {
  return /^\d{1,2}$/.test(text.trim()) && Number(text) <= TOLERANCE_MAX
    ? undefined
    : `Informe de 0 a ${TOLERANCE_MAX} dias.`;
}

/** Ainda dá para trocar de clube ou cancelar? */
export function isOpenSubscription(
  item: Pick<ClubSubscription, "status">,
): boolean {
  return item.status !== "ENDING" && item.status !== "ENDED";
}

/** O preço é o que o cliente já tem hoje? (não há o que trocar) */
export function isCurrentPrice(
  item: Pick<ClubSubscription, "club" | "billing" | "months">,
  clubId: string,
  price: Pick<ClubPrice, "billing" | "months">,
): boolean {
  return (
    item.club.id === clubId &&
    item.billing === price.billing &&
    item.months === price.months
  );
}

/** Erro do valor a devolver (centavos), que não passa do que foi pago. */
export function refundError(
  refundCents: number,
  paid: string,
): string | undefined {
  return refundCents > Math.round(Number(paid) * 100)
    ? "A devolução não pode ser maior que o valor pago."
    : undefined;
}

/** O que acontece ao cancelar: com devolução, a assinatura termina antes. */
export function cancelOutcome(
  preview: ClubCancelPreview,
  refundCents: number,
): Pick<ClubCancelPreview, "lastDay" | "uncoveredAppointments"> {
  return preview.refund && refundCents > 0 ? preview.refund : preview;
}
