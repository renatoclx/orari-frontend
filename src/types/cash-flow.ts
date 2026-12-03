// Fluxo de caixa (GET /cash-flow): espelho da resposta da API.

/** Um período por dia (de um mês) ou por mês (de 12 meses). */
export type CashFlowView = "day" | "month";

export type InflowOrigin = "appointments" | "packages" | "products";

/** Valor de uma linha num período: o pago e o previsto (texto, 2 casas). */
export type CashFlowSplit = { realized: string; forecast: string };

export type CashFlowPeriod = {
  /** "aaaa-mm-dd" (dia) ou "aaaa-mm" (mês). */
  period: string;
  /** Inteiro no futuro. */
  forecast: boolean;
  inflow: string;
  outflow: string;
  net: string;
  /** Nulos antes da data do saldo inicial (ou sem ele). */
  openingBalance: string | null;
  closingBalance: string | null;
  inflows: Record<InflowOrigin, CashFlowSplit>;
  /** Por id da categoria de despesa; só as com valor no período. */
  outflows: Record<string, CashFlowSplit>;
};

export type PendingTotal = { count: number; amount: string };

export type CashFlowResponse = {
  view: CashFlowView;
  month: string;
  today: string;
  opening: { amount: string; startDate: string } | null;
  periods: CashFlowPeriod[];
  totals: {
    inflow: string;
    outflow: string;
    net: string;
    openingBalance: string | null;
    closingBalance: string | null;
  };
  categories: { id: string; name: string }[];
  pending: {
    overdueReceivable: PendingTotal;
    undatedReceivable: PendingTotal;
    overduePayable: PendingTotal;
  };
};
