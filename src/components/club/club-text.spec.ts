import { describe, expect, it } from "vitest";
import {
  balanceText,
  toleranceLabel,
  benefitText,
  clubTitle,
  clubValidity,
  priceText,
  renewalText,
  weekDaysText,
} from "@/components/club/club-text";
import type { ClubBenefitBalance } from "@/types/club";

// O Intl separa "R$" do número com espaço inquebrável.
const plain = (text: string) => text.replace(/\u00a0/g, " ");

const balance: ClubBenefitBalance = {
  benefitId: "b",
  label: "Corte",
  quantity: 4,
  used: 1,
  scheduled: 0,
  remaining: 3,
  period: "MONTH",
  periodEnd: "2027-01-19",
};

describe("clubTitle", () => {
  it("não repete a palavra Clube", () => {
    expect(clubTitle("Flex")).toBe("Clube Flex");
    expect(clubTitle("Clube Gold")).toBe("Clube Gold");
    expect(clubTitle("Clubinho")).toBe("Clube Clubinho");
  });
});

describe("weekDaysText", () => {
  it("dias seguidos viram intervalo, em qualquer ordem de entrada", () => {
    expect(weekDaysText(["WEDNESDAY", "MONDAY", "TUESDAY"])).toBe(
      "de segunda a quarta",
    );
  });

  it("dois dias ou dias salteados são listados", () => {
    expect(weekDaysText(["MONDAY", "TUESDAY"])).toBe("segunda e terça");
    expect(weekDaysText(["MONDAY", "WEDNESDAY", "SATURDAY"])).toBe(
      "segunda, quarta e sábado",
    );
    expect(weekDaysText(["SUNDAY"])).toBe("domingo");
  });

  it("a semana inteira", () => {
    const all = [
      "MONDAY",
      "TUESDAY",
      "WEDNESDAY",
      "THURSDAY",
      "FRIDAY",
      "SATURDAY",
      "SUNDAY",
    ] as const;
    expect(weekDaysText([...all])).toBe("todos os dias");
    expect(clubValidity({ weekDays: [...all] })).toBe("Vale todos os dias");
    expect(clubValidity({ weekDays: ["MONDAY"] })).toBe("Vale só segunda");
  });
});

describe("benefitText e priceText", () => {
  it("serviços que dividem a quantidade, por semana e à vontade", () => {
    const services = [
      { id: "1", name: "Corte" },
      { id: "2", name: "Barba" },
    ];
    expect(
      benefitText({
        allServices: false,
        services,
        quantity: 1,
        period: "WEEK",
      }),
    ).toBe("Corte ou Barba: 1 por semana");
    expect(
      benefitText({
        allServices: true,
        services: [],
        quantity: null,
        period: "MONTH",
      }),
    ).toBe("Todos os serviços: à vontade");
  });

  it("o adiantado mostra o total pago de uma vez", () => {
    expect(
      plain(priceText({ billing: "UPFRONT", months: 12, monthlyPrice: "150" })),
    ).toBe("12 meses adiantado: R$ 1.800,00 (R$ 150,00 por mês)");
    expect(
      plain(
        priceText({ billing: "MONTHLY", months: 1, monthlyPrice: "170.00" }),
      ),
    ).toBe("Mensal: R$ 170,00");
  });
});

describe("balanceText", () => {
  it("restante, singular, esgotado e à vontade", () => {
    expect(balanceText(balance)).toBe("3 de 4 até 19/01");
    expect(balanceText({ ...balance, remaining: 1, period: "WEEK" })).toBe(
      "1 de 4 nesta semana",
    );
    expect(balanceText({ ...balance, remaining: 0 })).toBe("0 de 4 até 19/01");
    expect(balanceText({ ...balance, quantity: null, remaining: null })).toBe(
      "à vontade",
    );
  });
});

describe("renewalText", () => {
  const base = {
    status: "ACTIVE",
    billing: "MONTHLY",
    renewsOn: "2027-01-20",
    endDate: null,
    suspendedSince: null,
  } as const;

  it("mensal mostra a renovação; adiantado e cancelada, até quando vale", () => {
    expect(renewalText(base)).toBe("Renova em 20/01");
    expect(
      renewalText({ ...base, billing: "UPFRONT", endDate: "2027-06-10" }),
    ).toBe("Vale até 10/06");
    expect(
      renewalText({ ...base, status: "ENDING", endDate: "2027-01-19" }),
    ).toBe("Vale até 19/01");
  });

  it("suspensa mostra desde quando; aguardando pagamento não tem data", () => {
    expect(
      renewalText({
        ...base,
        status: "SUSPENDED",
        suspendedSince: "2026-12-01",
      }),
    ).toBe("Suspensa desde 01/12");
    expect(renewalText({ ...base, status: "AWAITING_PAYMENT" })).toBeNull();
  });
});

describe("toleranceLabel", () => {
  it("diz quando suspende, também sem nenhum dia de prazo", () => {
    expect(toleranceLabel(5)).toBe("Suspender após 5 dias de atraso");
    expect(toleranceLabel(1)).toBe("Suspender após 1 dia de atraso");
    expect(toleranceLabel(0)).toBe("Suspender assim que atrasar");
  });
});
