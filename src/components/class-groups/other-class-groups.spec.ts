import { describe, expect, it } from "vitest";
import {
  otherClassDayCount,
  otherClassErrors,
  toRecurrenceDays,
} from "@/components/class-groups/other-class-groups";

describe("toRecurrenceDays", () => {
  it("monta os dias na ordem da semana, com o fim pela duração", () => {
    expect(
      toRecurrenceDays({ THURSDAY: "19:00", MONDAY: "20:00" }, 60),
    ).toEqual([
      { weekDay: "MONDAY", startTime: "20:00", endTime: "21:00" },
      { weekDay: "THURSDAY", startTime: "19:00", endTime: "20:00" },
    ]);
  });

  it("ignora o dia ainda sem horário e não passa da meia-noite", () => {
    expect(toRecurrenceDays({ MONDAY: "", FRIDAY: "23:30" }, 60)).toEqual([
      { weekDay: "FRIDAY", startTime: "23:30", endTime: "24:00" },
    ]);
  });
});

describe("outras turmas", () => {
  const others = [
    { key: "a", classGroupId: "turma-1", dayTimes: { THURSDAY: "19:00" } },
    { key: "b", classGroupId: "", dayTimes: {} },
    { key: "c", classGroupId: "turma-2", dayTimes: {} },
  ];

  it("soma os dias de todas", () => {
    expect(otherClassDayCount(others)).toBe(1);
  });

  it("pede a turma e, com ela, ao menos um dia", () => {
    expect(otherClassErrors(others)).toEqual({
      b: { classGroup: "Selecione a turma.", days: undefined },
      c: { classGroup: undefined, days: "Escolha ao menos um dia da turma." },
    });
    expect(otherClassErrors([others[0]])).toEqual({});
  });
});
