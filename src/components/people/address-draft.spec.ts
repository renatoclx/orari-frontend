import { describe, expect, it } from "vitest";
import { draftFromInitial } from "@/components/people/address-draft";

const states = [
  { id: "s1", name: "Minas Gerais", acronym: "MG" },
  { id: "s2", name: "São Paulo", acronym: "SP" },
];

describe("draftFromInitial", () => {
  it("sem valor inicial, o rascunho é vazio e do tipo MAIN", () => {
    expect(draftFromInitial(undefined, states)).toMatchObject({
      type: "MAIN",
      cep: "",
      stateId: "",
      cityId: "",
    });
  });

  it("com valor inicial, preenche campos e acha o estado pela UF", () => {
    expect(
      draftFromInitial(
        {
          cep: "15200000",
          street: "Rua A",
          number: "10",
          neighborhood: "",
          complement: "Sala 2",
          cityId: "c1",
          cityName: "José Bonifácio",
          stateAcronym: "SP",
        },
        states,
      ),
    ).toEqual({
      type: "MAIN",
      cep: "15200000",
      street: "Rua A",
      number: "10",
      neighborhood: "",
      complement: "Sala 2",
      stateId: "s2",
      cityId: "c1",
      cityName: "José Bonifácio",
    });
  });
});
