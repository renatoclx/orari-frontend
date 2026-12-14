import { describe, expect, it } from "vitest";
import { toCompanyAddress } from "@/services/company-address";

describe("toCompanyAddress", () => {
  it("lê o endereço da API (cidade aninhada)", () => {
    expect(
      toCompanyAddress({
        cep: "15200000",
        street: "Rua A",
        number: "10",
        neighborhood: null,
        complement: null,
        cityId: "c1",
        city: { id: "c1", name: "José Bonifácio", state: { acronym: "SP" } },
      }),
    ).toEqual({
      cep: "15200000",
      street: "Rua A",
      number: "10",
      neighborhood: "",
      complement: "",
      cityId: "c1",
      cityName: "José Bonifácio",
      stateAcronym: "SP",
    });
  });

  it("sem endereço (ausente ou null), devolve null", () => {
    expect(toCompanyAddress(null)).toBeNull();
    expect(toCompanyAddress(undefined)).toBeNull();
  });
});
