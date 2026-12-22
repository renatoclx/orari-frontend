import { describe, expect, it } from "vitest";
import {
  clubCommissionCents,
  normalCommissionCents,
  pickExample,
} from "@/components/club/commission-example";

const cut = {
  id: "cut",
  name: "Corte",
  price: "50.00",
  commissionType: "PERCENT" as const,
  commissionValue: "40.00",
};
const beard = {
  id: "beard",
  name: "Barba",
  price: "35.00",
  commissionType: "FIXED" as const,
  commissionValue: "12.50",
};
const noCommission = { id: "x", name: "Sobrancelha", price: "20.00" };

describe("exemplo da comissão", () => {
  it("percentual e valor fixo", () => {
    expect(normalCommissionCents(cut)).toBe(2000);
    expect(normalCommissionCents(beard)).toBe(1250);
    expect(normalCommissionCents(noCommission)).toBeNull();
  });

  it("usa o primeiro serviço do clube que tem comissão", () => {
    const all = [noCommission, cut, beard];
    expect(pickExample(all, "all").name).toBe("Corte");
    expect(pickExample(all, ["beard"]).name).toBe("Barba");
  });

  it("sem serviço que sirva, usa o exemplo redondo", () => {
    expect(pickExample([noCommission], "all")).toEqual({
      name: "Serviço",
      priceCents: 5000,
      commissionCents: 2000,
    });
  });

  it("corte de R$ 50 com 40%: 100% = R$ 20, 50% = R$ 10, 0% = nada", () => {
    const example = pickExample([cut], "all");
    expect(clubCommissionCents(example, 100)).toBe(2000);
    expect(clubCommissionCents(example, 50)).toBe(1000);
    expect(clubCommissionCents(example, 0)).toBe(0);
  });
});
