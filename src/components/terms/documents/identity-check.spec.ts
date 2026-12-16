import { describe, expect, it } from "vitest";
import {
  isIdentityReason,
  validateIdentity,
} from "@/components/terms/documents/identity-check";

describe("validateIdentity", () => {
  it("pede os dois campos quando vazios", () => {
    expect(validateIdentity("", "")).toEqual({
      document: "Informe o CPF.",
      birthDate: "Informe a data de nascimento.",
    });
  });

  it("recusa CPF com dígitos verificadores errados", () => {
    expect(validateIdentity("12345678900", "2000-01-01")).toEqual({
      document: "CPF inválido. Confira os números.",
    });
  });

  it("aceita CPF válido e nascimento preenchido", () => {
    expect(validateIdentity("52998224725", "2000-01-01")).toEqual({});
  });
});

describe("isIdentityReason", () => {
  it("reconhece os motivos de identidade", () => {
    expect(isIdentityReason("DOCUMENT_MISMATCH")).toBe(true);
    expect(isIdentityReason("BIRTH_DATE_MISMATCH")).toBe(true);
    expect(isIdentityReason("LOCKED")).toBe(true);
    expect(isIdentityReason("OTHER")).toBe(false);
    expect(isIdentityReason(undefined)).toBe(false);
  });
});
