import "server-only";

import { apiFetch } from "@/services/api";
import type { CashFlowResponse, CashFlowView } from "@/types/cash-flow";

/** Fluxo de caixa por dia (do mês) ou por mês (12 meses até ele). */
export function getCashFlow(params: {
  view: CashFlowView;
  /** "aaaa-mm"; sem ele, o mês atual. */
  month?: string;
}): Promise<CashFlowResponse> {
  const query = new URLSearchParams({ view: params.view });
  if (params.month) query.set("month", params.month);
  return apiFetch<CashFlowResponse>(`/cash-flow?${query}`);
}

/** Informa ou substitui o saldo inicial (valor em reais e a data dele). */
export async function saveOpeningBalance(input: {
  amount: number;
  startDate: string;
}): Promise<void> {
  await apiFetch("/cash-flow/opening-balance", {
    method: "PUT",
    body: JSON.stringify(input),
  });
}
