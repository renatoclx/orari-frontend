import type { ClientPlanItem, ClientPlanStatus } from "@/types/client-plan";

/** Rótulos da situação da contratação. */
export const CLIENT_PLAN_STATUS: Record<ClientPlanStatus, string> = {
  active: "Ativa",
  cancelled: "Cancelada",
  ended: "Encerrada",
  replaced: "Trocada",
};

/**
 * Situação pela mesma regra do filtro da API: cancelada quando tem data de
 * cancelamento; encerrada quando o período já terminou; senão, ativa (inclusive
 * a que ainda vai começar). `today` no fuso da empresa.
 */
export function clientPlanStatus(
  item: Pick<ClientPlanItem, "cancelledAt" | "endDate" | "replacedById">,
  today: string,
): ClientPlanStatus {
  if (item.cancelledAt) return "cancelled";
  if (item.endDate >= today) return "active";
  // Terminou: por troca de plano ou pelo fim do período.
  return item.replacedById ? "replaced" : "ended";
}

export const BILLING_LABEL = {
  INTEGRAL: "Integral",
  MONTHLY: "Mensal",
} as const;
