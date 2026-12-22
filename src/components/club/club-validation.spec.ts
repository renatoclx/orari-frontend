import { describe, expect, it } from "vitest";
import {
  firstErrorId,
  hasErrors,
  initialClubValues,
  termsChanged,
  toClubInput,
  validateClubForm,
  type ClubFormValues,
} from "@/components/club/club-validation";
import type { Club } from "@/types/club";

const values = (patch: Partial<ClubFormValues> = {}): ClubFormValues => ({
  name: "Flex",
  description: "",
  weekDays: ["MONDAY", "TUESDAY"],
  commissionPercent: "100",
  showInApp: false,
  benefits: [
    {
      key: "a",
      allServices: false,
      serviceIds: ["cut"],
      limit: "MONTH",
      quantity: "4",
    },
  ],
  monthlyPrice: "17000",
  upfront: [{ key: "u", months: "12", price: "15000" }],
  ...patch,
});

const club: Club = {
  id: "club",
  name: "Flex",
  description: null,
  weekDays: ["MONDAY", "TUESDAY"],
  commissionPercent: "100.00",
  showInApp: false,
  isActive: true,
  activeSubscribers: 12,
  benefits: [
    {
      id: "a",
      allServices: false,
      services: [{ id: "cut", name: "Corte" }],
      quantity: 4,
      period: "MONTH",
    },
  ],
  prices: [
    { id: "m", billing: "MONTHLY", months: 1, monthlyPrice: "170.00" },
    { id: "u", billing: "UPFRONT", months: 12, monthlyPrice: "150.00" },
  ],
};

describe("validateClubForm", () => {
  it("aceita um clube completo e recusa o cadastro em branco", () => {
    expect(hasErrors(validateClubForm(values()))).toBe(false);
    const errors = validateClubForm(initialClubValues());
    expect(Object.keys(errors)).toEqual(["name", "benefits", "monthlyPrice"]);
    expect(firstErrorId(errors)).toBe("club-name");
  });

  it("basta um preço: só o mensal ou só o adiantado", () => {
    expect(hasErrors(validateClubForm(values({ upfront: [] })))).toBe(false);
    expect(hasErrors(validateClubForm(values({ monthlyPrice: "" })))).toBe(
      false,
    );
  });

  it("à vontade dispensa a quantidade; todos os serviços dispensa a escolha", () => {
    const benefit = values().benefits[0];
    const check = (patch: object) =>
      validateClubForm(values({ benefits: [{ ...benefit, ...patch }] }))
        .benefits;
    expect(check({ limit: "FREE", quantity: "" })).toBeUndefined();
    expect(check({ allServices: true, serviceIds: [] })).toBeUndefined();
    expect(check({ quantity: "0" })).toHaveProperty("a");
    expect(check({ serviceIds: [] })).toHaveProperty("a");
  });

  it("serviço inativado precisa sair", () => {
    expect(validateClubForm(values(), ["cut"]).benefits?.a).toMatch(/inativos/);
  });

  it("adiantado de 2 a 24 meses, sem repetir e com valor", () => {
    const errors = validateClubForm(
      values({
        upfront: [
          { key: "1", months: "1", price: "100" },
          { key: "2", months: "6", price: "" },
          { key: "3", months: "12", price: "100" },
          { key: "4", months: "12", price: "100" },
          { key: "5", months: "25", price: "100" },
        ],
      }),
    );
    expect(Object.keys(errors.upfront ?? {})).toEqual(["1", "2", "4", "5"]);
  });

  it("comissão de 0 a 100", () => {
    const check = (commissionPercent: string) =>
      validateClubForm(values({ commissionPercent })).commissionPercent;
    expect(check("0")).toBeUndefined();
    expect(check("37,5")).toBeUndefined();
    for (const bad of ["", "101", "-1", "abc"]) {
      expect(check(bad)).toBeDefined();
    }
  });
});

describe("toClubInput", () => {
  it("converte centavos em reais e monta os preços", () => {
    const input = toClubInput(values());
    expect(input.prices).toEqual([
      { billing: "MONTHLY", months: 1, monthlyPrice: 170 },
      { billing: "UPFRONT", months: 12, monthlyPrice: 150 },
    ]);
    expect(input.description).toBeNull();
  });

  it("todos os serviços vai com a lista vazia; à vontade, sem quantidade", () => {
    const [benefit] = values().benefits;
    const input = toClubInput(
      values({
        benefits: [{ ...benefit, allServices: true, limit: "FREE" }],
      }),
    );
    expect(input.benefits).toEqual([
      { allServices: true, serviceIds: [], quantity: null, period: "MONTH" },
    ]);
  });
});

describe("termsChanged", () => {
  const current = initialClubValues(club);

  it("nome, descrição, app e a ordem dos dias não mudam o combinado", () => {
    expect(
      termsChanged(club, {
        ...current,
        name: "Outro",
        description: "Nova",
        showInApp: true,
        weekDays: ["TUESDAY", "MONDAY"],
      }),
    ).toBe(false);
  });

  it("dias, comissão, quantidade e preço mudam", () => {
    const [benefit] = current.benefits;
    for (const patch of [
      { weekDays: ["MONDAY"] },
      { commissionPercent: "50" },
      { monthlyPrice: "18000" },
      { upfront: [] },
      { benefits: [{ ...benefit, quantity: "5" }] },
    ] as Partial<ClubFormValues>[]) {
      expect(termsChanged(club, { ...current, ...patch })).toBe(true);
    }
  });
});
