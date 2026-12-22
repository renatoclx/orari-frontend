import { describe, expect, it } from "vitest";
import { CLUB_LAUNCH_DATE, isClubNew } from "@/components/club/club-launch";
import { shiftDateString } from "@/utils/time";

const at = (days: number) =>
  new Date(`${shiftDateString(CLUB_LAUNCH_DATE, days)}T12:00:00Z`);

describe("isClubNew", () => {
  it("mostra o selo do lançamento até o 60º dia e depois some", () => {
    expect(isClubNew(at(0))).toBe(true);
    expect(isClubNew(at(59))).toBe(true);
    expect(isClubNew(at(60))).toBe(false);
  });
});
