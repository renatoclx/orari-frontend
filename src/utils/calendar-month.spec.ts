import { describe, expect, it } from "vitest";
import { calendarStartMonth } from "@/utils/calendar-month";

const today = new Date(2026, 11, 14);

describe("calendarStartMonth", () => {
  it("com data escolhida, abre nela", () => {
    const date = new Date(2030, 4, 2);
    expect(calendarStartMonth({ date, today })).toBe(date);
  });

  it("sem data, abre em hoje mesmo com limite lá na frente", () => {
    const maxDate = new Date(2036, 11, 14);
    expect(calendarStartMonth({ maxDate, today })).toBe(today);
  });

  it("hoje depois do limite máximo: abre no limite", () => {
    const maxDate = new Date(2026, 0, 1);
    expect(calendarStartMonth({ maxDate, today })).toBe(maxDate);
  });

  it("hoje antes do limite mínimo: abre no limite", () => {
    const minDate = new Date(2027, 2, 1);
    expect(calendarStartMonth({ minDate, today })).toBe(minDate);
  });
});
