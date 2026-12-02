import { describe, expect, it } from "vitest";
import { clientPlanStatus } from "@/components/client-plans/client-plan-status";

describe("clientPlanStatus", () => {
  const base = { cancelledAt: null, endDate: "2026-12-31", replacedById: null };

  it("ativa até o último dia do período", () => {
    expect(clientPlanStatus(base, "2026-12-31")).toBe("active");
  });

  it("encerrada depois do fim do período", () => {
    expect(clientPlanStatus(base, "2027-01-01")).toBe("ended");
  });

  it("cancelada vale antes de tudo", () => {
    expect(
      clientPlanStatus(
        { ...base, cancelledAt: "2026-11-01T12:00:00Z" },
        "2026-11-02",
      ),
    ).toBe("cancelled");
  });

  it("trocada: ativa até a véspera da troca, depois trocada", () => {
    const replaced = { ...base, replacedById: "new-plan" };
    expect(clientPlanStatus(replaced, "2026-12-31")).toBe("active");
    expect(clientPlanStatus(replaced, "2027-01-01")).toBe("replaced");
  });
});
