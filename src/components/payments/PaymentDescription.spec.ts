import { describe, expect, it } from "vitest";
import { describePayment } from "@/components/payments/PaymentDescription";

const club = {
  appointment: null,
  clientPlan: null,
  clubSubscription: {
    id: "s1",
    clubName: "Flex",
    billing: "MONTHLY" as const,
    from: "2026-12-22T00:00:00.000Z",
    to: "2027-01-21T00:00:00.000Z",
  },
};

describe("describePayment: clube", () => {
  it("diz o clube e o mês da mensalidade", () => {
    expect(describePayment(club, "America/Sao_Paulo")).toBe(
      "Clube Flex · mensalidade, 22/12/2026 a 21/01/2027",
    );
  });

  it("o adiantado ainda não pago não tem datas", () => {
    const { clubSubscription } = club;
    expect(
      describePayment(
        {
          ...club,
          clubSubscription: {
            ...clubSubscription,
            billing: "UPFRONT",
            from: null,
            to: null,
          },
        },
        "America/Sao_Paulo",
      ),
    ).toBe("Clube Flex · prazo adiantado");
  });
});
