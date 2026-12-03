// Filtros do fluxo de caixa (na URL), comuns ao servidor e ao navegador.
import type { CashFlowView } from "@/types/cash-flow";

export const CASH_FLOW_PATH = "/financeiro/fluxo-de-caixa";

type SearchParams = Record<string, string | string[] | undefined>;

// Na URL em português (?visao=diario|mensal); na API, day|month.
const VIEW_PARAM: Record<CashFlowView, string> = {
  day: "diario",
  month: "mensal",
};

/** Visão e mês da URL; valor inválido é ignorado (vale o padrão). */
export function parseCashFlowFilters(searchParams: SearchParams): {
  view: CashFlowView;
  month: string | undefined;
} {
  const month =
    typeof searchParams.mes === "string" &&
    /^\d{4}-(0[1-9]|1[0-2])$/.test(searchParams.mes)
      ? searchParams.mes
      : undefined;
  return {
    view: searchParams.visao === VIEW_PARAM.month ? "month" : "day",
    month,
  };
}

/** Link da tela com a visão e o mês. */
export function cashFlowHref(view: CashFlowView, month: string): string {
  const query = new URLSearchParams({ visao: VIEW_PARAM[view], mes: month });
  return `${CASH_FLOW_PATH}?${query}`;
}

/** Mês "aaaa-mm" somado de `delta` meses. */
export function shiftMonth(month: string, delta: number): string {
  const [year, m] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, m - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}
