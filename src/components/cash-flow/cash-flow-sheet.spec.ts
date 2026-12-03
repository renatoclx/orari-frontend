import { describe, expect, it } from "vitest";
import { buildSheet } from "@/components/cash-flow/cash-flow-sheet";
import type { CashFlowPeriod, CashFlowResponse } from "@/types/cash-flow";

const split = (realized = "0.00", forecast = "0.00") => ({ realized, forecast });

function period(overrides: Partial<CashFlowPeriod> = {}): CashFlowPeriod {
  return {
    period: "2026-12-01",
    forecast: false,
    inflow: "0.00",
    outflow: "0.00",
    net: "0.00",
    openingBalance: null,
    closingBalance: null,
    inflows: { appointments: split(), packages: split(), products: split() },
    outflows: {},
    ...overrides,
  };
}

function response(periods: CashFlowPeriod[]): CashFlowResponse {
  return {
    view: "day",
    month: "2026-12",
    today: "2026-12-03",
    opening: null,
    periods,
    totals: {
      inflow: "0.00",
      outflow: "0.00",
      net: "0.00",
      openingBalance: null,
      closingBalance: null,
    },
    categories: [
      { id: "cat-a", name: "Aluguel" },
      { id: "cat-b", name: "Comissões" },
    ],
    pending: {
      overdueReceivable: { count: 0, amount: "0.00" },
      undatedReceivable: { count: 0, amount: "0.00" },
      overduePayable: { count: 0, amount: "0.00" },
    },
  };
}

const labels = (rows: ReturnType<typeof buildSheet>) =>
  rows.map((row) => row.label);

describe("buildSheet", () => {
  it("monta seções, linhas e totais na ordem", () => {
    const rows = buildSheet(
      response([
        period({
          inflow: "30.00",
          outflow: "15.00",
          net: "15.00",
          inflows: {
            appointments: split("10.00"),
            packages: split("10.00"),
            products: split("10.00"),
          },
          outflows: { "cat-a": split("5.00"), "cat-b": split("10.00") },
        }),
      ]),
    );
    expect(labels(rows)).toEqual([
      "Entradas",
      "Atendimentos",
      "Pacotes",
      "Produtos",
      "Total de entradas",
      "Saídas",
      "Aluguel",
      "Comissões",
      "Total de saídas",
      "Resultado",
      "Saldo inicial",
      "Saldo final",
    ]);
    expect(rows.find((row) => row.label === "Total de saídas")).toMatchObject({
      kind: "total",
      values: ["15.00"],
    });
    expect(rows[0].kind).toBe("section");
  });

  it("omite origem sem valor no intervalo", () => {
    const rows = buildSheet(
      response([
        period({ inflows: { appointments: split("10.00"), packages: split(), products: split() } }),
      ]),
    );
    expect(labels(rows)).not.toContain("Produtos");
    expect(labels(rows)).not.toContain("Pacotes");
    expect(labels(rows)).toContain("Atendimentos");
  });

  it("célula soma realizado e previsto", () => {
    const rows = buildSheet(
      response([
        period({
          inflows: {
            appointments: split(),
            packages: split("10.00", "5.00"),
            products: split(),
          },
        }),
      ]),
    );
    expect(rows.find((row) => row.label === "Pacotes")!.values).toEqual([
      "15.00",
    ]);
  });

  it("saldo nulo vira null e categoria sem valor no período fica null", () => {
    const rows = buildSheet(
      response([
        period({ outflows: { "cat-a": split("5.00") } }),
        period({ period: "2026-12-02", openingBalance: "100.00", closingBalance: "90.00" }),
      ]),
    );
    expect(rows.find((row) => row.label === "Saldo inicial")!.values).toEqual([
      null,
      "100.00",
    ]);
    expect(rows.find((row) => row.label === "Aluguel")!.values).toEqual([
      "5.00",
      null,
    ]);
  });

  it("saldo zero aparece como valor; total zero fica vazio", () => {
    const rows = buildSheet(
      response([period({ openingBalance: "0.00", closingBalance: "0.00" })]),
    );
    expect(rows.find((row) => row.label === "Saldo inicial")!.values).toEqual([
      "0.00",
    ]);
    expect(rows.find((row) => row.label === "Total de entradas")!.values).toEqual(
      [null],
    );
    expect(rows.find((row) => row.label === "Resultado")!.values).toEqual([
      null,
    ]);
  });
});
