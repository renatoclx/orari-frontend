import { describe, expect, it } from "vitest";
import {
  intervalText,
  isPaymentOverdue,
  monthLabel,
  paymentKind,
  paymentPeriod,
  showsBalance,
  visitNote,
} from "@/components/club/client/client-club-text";
import type { ClubBenefitBalance } from "@/types/club";

describe("textos do clube no histórico", () => {
  it("mês e intervalo entre visitas", () => {
    expect(monthLabel("2026-12")).toBe("dez");
    expect(monthLabel("2027-01")).toBe("jan");
    expect(intervalText(null)).toBeNull();
    expect(intervalText(1)).toBe("Todo dia");
    expect(intervalText(11.6)).toBe("A cada 12 dias");
  });

  it("só anota a visita que foge do normal", () => {
    expect(visitNote({ releasedBy: null, returnedAt: null })).toBeNull();
    expect(
      visitNote({ releasedBy: { id: "u", name: "Ana" }, returnedAt: null }),
    ).toBe("Liberado sem cobrar por Ana");
    expect(
      visitNote({ releasedBy: null, returnedAt: "2026-12-22T19:00:00Z" }),
    ).toBe("Falta não descontada");
  });

  it("cobrança: tipo e período", () => {
    expect(paymentKind({ billing: "MONTHLY", months: 1 })).toBe("Mensalidade");
    expect(paymentKind({ billing: "UPFRONT", months: 12 })).toBe(
      "12 meses adiantado",
    );
    expect(
      paymentPeriod({ periodStart: "2026-12-22", periodEnd: "2027-01-21" }),
    ).toBe("22/12 a 21/01");
    expect(paymentPeriod({ periodStart: null, periodEnd: null })).toBeNull();
  });

  it("só atrasa depois do dia do vencimento, e só o que está em aberto", () => {
    const due = { status: "PENDING", dueDate: "2026-12-22" } as const;
    expect(isPaymentOverdue(due, "2026-12-22")).toBe(false);
    expect(isPaymentOverdue(due, "2026-12-23")).toBe(true);
    expect(isPaymentOverdue({ ...due, status: "PAID" }, "2026-12-23")).toBe(
      false,
    );
    expect(isPaymentOverdue({ ...due, dueDate: null }, "2026-12-23")).toBe(
      false,
    );
  });

  it("não mostra o que sobrou a quem não pode usar", () => {
    const balances = [{ benefitId: "b" } as ClubBenefitBalance];
    expect(showsBalance({ status: "LATE", balances })).toBe(true);
    expect(showsBalance({ status: "SUSPENDED", balances })).toBe(false);
    expect(showsBalance({ status: "ACTIVE", balances: [] })).toBe(false);
  });
});
