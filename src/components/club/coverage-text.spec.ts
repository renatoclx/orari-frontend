import { describe, expect, it } from "vitest";
import {
  clubUsageText,
  coverageMessage,
  otherTimeHelps,
} from "@/components/club/coverage-text";
import type { ClubCoverage } from "@/types/club";

const coverage: ClubCoverage = {
  subscriptionId: "s",
  clubName: "Flex",
  covered: true,
  reason: null,
  weekDays: ["MONDAY", "TUESDAY", "WEDNESDAY"],
  balance: {
    benefitId: "b",
    label: "Corte",
    quantity: 4,
    used: 1,
    scheduled: 0,
    remaining: 3,
    period: "MONTH",
    periodEnd: "2027-01-19",
  },
  price: "50.00",
};
// 14/01/2027 é quinta-feira.
const context = {
  coverage,
  clientName: "João Pereira",
  serviceName: "Corte",
  date: "2027-01-14",
};
const message = (patch: Partial<ClubCoverage>) =>
  coverageMessage({ ...context, coverage: { ...coverage, ...patch } });
const refusal = (reason: ClubCoverage["reason"]) =>
  message({ covered: false, reason });

describe("textos do dialog da agenda", () => {
  it("coberto: quanto ainda tem e até quando", () => {
    expect(message({})).toEqual({
      title: "Corte: João ainda tem 3 no Clube Flex",
      detail: "Valem até 19/01",
    });
    expect(
      message({ balance: { ...coverage.balance!, remaining: 1 } }).detail,
    ).toBe("Vale até 19/01");
    expect(
      message({
        balance: { ...coverage.balance!, quantity: null, remaining: null },
      }),
    ).toEqual({
      title: "João tem Corte à vontade no Clube Flex",
      detail: null,
    });
  });

  it("dia fora do clube", () => {
    expect(refusal("DAY")).toEqual({
      title: "O Clube Flex não vale na quinta",
      detail: "Só de segunda a quarta",
    });
  });

  it("já usou tudo, e o serviço que não entra", () => {
    expect(refusal("NO_BALANCE")).toEqual({
      title: "Corte: João já usou tudo neste mês",
      detail: "O mês do clube vai até 19/01",
    });
    expect(refusal("SERVICE").title).toBe("Corte não entra no Clube Flex");
  });

  it("todo motivo tem um texto próprio", () => {
    const titles = (
      [
        "DAY",
        "NO_BALANCE",
        "SERVICE",
        "SUSPENDED",
        "NOT_STARTED",
        "ENDED",
      ] as const
    ).map((reason) => refusal(reason).title);
    expect(new Set(titles).size).toBe(6);
  });

  it("só oferece outro horário quando ele pode resolver", () => {
    expect(otherTimeHelps("DAY")).toBe(true);
    expect(otherTimeHelps("NO_BALANCE")).toBe(true);
    expect(otherTimeHelps("SERVICE")).toBe(false);
    expect(otherTimeHelps("SUSPENDED")).toBe(false);
  });

  it("diz como o atendimento entrou no clube", () => {
    const usage = { releasedById: null, returnedAt: null };
    expect(clubUsageText(usage)).toBe("Pelo clube");
    expect(clubUsageText({ ...usage, releasedById: "u1" })).toContain(
      "liberado",
    );
    expect(
      clubUsageText({ ...usage, returnedAt: "2027-01-10T12:00:00Z" }),
    ).toContain("não descontada");
  });
});
