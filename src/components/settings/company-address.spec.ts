import { describe, expect, it } from "vitest";
import {
  addressPayload,
  describeAddress,
  fromDraft,
  unconfirmedAddressMessage,
} from "@/components/settings/company-address";

const draft = {
  type: "MAIN" as const,
  cep: "15200000",
  street: "Rua A",
  number: "10",
  neighborhood: "",
  complement: "Sala 2",
  cityId: "city-1",
  cityName: "José Bonifácio",
  stateAcronym: "SP",
};

describe("endereço da empresa", () => {
  it("fromDraft guarda só o que a tela exibe e envia", () => {
    expect(fromDraft(draft)).toEqual({
      cep: "15200000",
      street: "Rua A",
      number: "10",
      neighborhood: "",
      complement: "Sala 2",
      cityId: "city-1",
      cityName: "José Bonifácio",
      stateAcronym: "SP",
    });
  });

  it("addressPayload omite opcionais vazios e não leva o nome da cidade", () => {
    expect(addressPayload(fromDraft(draft))).toEqual({
      cep: "15200000",
      street: "Rua A",
      number: "10",
      complement: "Sala 2",
      cityId: "city-1",
    });
  });

  it("addressPayload de nada é null (limpar)", () => {
    expect(addressPayload(null)).toBeNull();
  });

  it("describeAddress monta as duas linhas da exibição", () => {
    expect(
      describeAddress({
        ...fromDraft(draft),
        neighborhood: "Centro",
      }),
    ).toEqual({
      line1: "Rua A, 10 – Sala 2",
      line2: "Centro, José Bonifácio/SP",
    });
  });

  it("endereço aberto e não confirmado bloqueia o salvar com aviso", () => {
    expect(unconfirmedAddressMessage(true)).toBe(
      "Confirme o endereço em “Usar este endereço” ou cancele a edição.",
    );
    expect(unconfirmedAddressMessage(false)).toBeNull();
  });
});
