import { describe, expect, it } from "vitest";
import {
  cashFlowHref,
  parseCashFlowFilters,
  shiftMonth,
} from "@/components/cash-flow/cash-flow-filters";

describe("parseCashFlowFilters", () => {
  it("padrão diário e mês atual", () => {
    expect(parseCashFlowFilters({})).toEqual({ view: "day", month: undefined });
  });

  it("mensal pelo ?visao=mensal", () => {
    expect(parseCashFlowFilters({ visao: "mensal", mes: "2026-11" })).toEqual({
      view: "month",
      month: "2026-11",
    });
  });

  it("ignora visão e mês inválidos", () => {
    expect(parseCashFlowFilters({ visao: "anual", mes: "2026-13" })).toEqual({
      view: "day",
      month: undefined,
    });
  });
});

describe("shiftMonth", () => {
  it("vira o ano para a frente e para trás", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-06", -12)).toBe("2025-06");
  });
});

describe("cashFlowHref", () => {
  it("leva a visão e o mês na URL", () => {
    expect(cashFlowHref("month", "2026-11")).toBe(
      "/financeiro/fluxo-de-caixa?visao=mensal&mes=2026-11",
    );
    expect(cashFlowHref("day", "2026-12")).toBe(
      "/financeiro/fluxo-de-caixa?visao=diario&mes=2026-12",
    );
  });
});
