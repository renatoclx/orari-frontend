import { describe, expect, it } from "vitest";
import {
  cancelOutcome,
  isCurrentPrice,
  refundError,
  toleranceError,
} from "@/components/club/subscription-rules";
import type { ClubCancelPreview } from "@/types/club";

describe("toleranceError", () => {
  it("aceita de 0 a 30 dias", () => {
    expect(toleranceError("0")).toBeUndefined();
    expect(toleranceError("30")).toBeUndefined();
    for (const bad of ["", "31", "-1", "2,5"]) {
      expect(toleranceError(bad)).toBeDefined();
    }
  });
});

describe("refundError", () => {
  it("devolve até o valor pago", () => {
    expect(refundError(180000, "1800.00")).toBeUndefined();
    expect(refundError(180001, "1800.00")).toBeDefined();
  });
});

describe("isCurrentPrice", () => {
  const item = {
    club: { id: "flex", name: "Flex" },
    billing: "UPFRONT",
    months: 12,
  } as const;

  it("compara clube, forma de pagar e prazo", () => {
    expect(isCurrentPrice(item, "flex", item)).toBe(true);
    expect(isCurrentPrice(item, "gold", item)).toBe(false);
    expect(isCurrentPrice(item, "flex", { ...item, months: 6 })).toBe(false);
  });
});

describe("cancelOutcome", () => {
  const refund = {
    paid: "1800.00",
    monthsUsed: 3,
    fullMonthlyPrice: "170.00",
    suggested: "1290.00",
    lastDay: "2027-01-19",
    uncoveredAppointments: [
      { id: "1", startAt: "2027-01-25T13:00:00.000Z", serviceName: "Corte" },
    ],
  };
  const preview: ClubCancelPreview = {
    lastDay: "2027-10-19",
    uncoveredAppointments: [],
    refund,
  };

  it("com devolução termina antes; sem devolução, no fim do prazo", () => {
    expect(cancelOutcome(preview, 129000)).toBe(refund);
    expect(cancelOutcome(preview, 0)).toBe(preview);
  });

  it("no mensal não há devolução", () => {
    const monthly = { ...preview, refund: null };
    expect(cancelOutcome(monthly, 0)).toBe(monthly);
  });
});
