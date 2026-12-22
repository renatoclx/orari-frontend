import { describe, expect, it } from "vitest";
import { isMissingSignatureMessage } from "./pro-terms";

describe("isMissingSignatureMessage", () => {
  it("reconhece a recusa da API por falta de assinatura salva", () => {
    expect(
      isMissingSignatureMessage("Cadastre sua assinatura antes de assinar"),
    ).toBe(true);
    expect(
      isMissingSignatureMessage("Cadastre sua assinatura antes de assinar."),
    ).toBe(true);
  });

  it("outros erros não abrem o cadastro da assinatura", () => {
    expect(isMissingSignatureMessage("Este documento foi cancelado")).toBe(false);
    expect(isMissingSignatureMessage("")).toBe(false);
  });
});
