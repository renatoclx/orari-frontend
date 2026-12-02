import { describe, expect, it } from "vitest";
import {
  groupByDay,
  weekDayHeader,
  weekDays,
  weekLabel,
} from "@/components/agenda/agenda-week";

describe("weekDays", () => {
  it("vai de segunda a domingo da semana da data", () => {
    // 2026-12-02 é uma quarta-feira.
    expect(weekDays("2026-12-02")).toEqual([
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
      "2026-12-06",
    ]);
  });

  it("domingo fecha a semana que começou na segunda anterior", () => {
    expect(weekDays("2026-12-06")[0]).toBe("2026-11-30");
    expect(weekDays("2026-12-07")[0]).toBe("2026-12-07");
  });
});

describe("weekLabel", () => {
  it("no mesmo mês, só o dia inicial", () => {
    expect(weekLabel(weekDays("2026-12-09"))).toBe(
      "7 a 13 de dezembro de 2026",
    );
  });

  it("entre dois meses e na virada do ano", () => {
    expect(weekLabel(weekDays("2026-12-02"))).toBe(
      "30 de novembro a 6 de dezembro de 2026",
    );
    expect(weekLabel(weekDays("2026-12-30"))).toBe(
      "28 de dezembro de 2026 a 3 de janeiro de 2027",
    );
  });
});

describe("weekDayHeader", () => {
  it("dia da semana abreviado e dia/mês", () => {
    expect(weekDayHeader("2026-12-07")).toEqual({
      weekDay: "Seg",
      day: "07/12",
    });
    expect(weekDayHeader("2026-12-13")).toEqual({
      weekDay: "Dom",
      day: "13/12",
    });
  });
});

describe("groupByDay", () => {
  const days = weekDays("2026-12-02");
  const start = (item: { startAt: string }) => item.startAt;

  it("separa pelo dia no fuso da empresa, com todos os dias presentes", () => {
    const groups = groupByDay(
      [
        { startAt: "2026-12-01T12:00:00.000Z" },
        // 23:30 de terça em São Paulo (02:30 UTC de quarta).
        { startAt: "2026-12-02T02:30:00.000Z" },
        { startAt: "2026-12-04T13:00:00.000Z" },
      ],
      days,
      start,
      "America/Sao_Paulo",
    );
    expect(groups.get("2026-12-01")).toHaveLength(2);
    expect(groups.get("2026-12-04")).toHaveLength(1);
    expect(groups.get("2026-12-06")).toEqual([]);
    expect([...groups.keys()]).toEqual(days);
  });

  it("deixa de fora o que é de outra semana", () => {
    const groups = groupByDay(
      [{ startAt: "2026-12-08T12:00:00.000Z" }],
      days,
      start,
      "America/Sao_Paulo",
    );
    expect([...groups.values()].flat()).toEqual([]);
  });
});
