import { describe, expect, it } from "vitest";
import {
  segmentFromQuery,
  toSignupInput,
  validateSignup,
  type SignupValues,
} from "@/components/auth/signup-validation";

const valid: SignupValues = {
  companyName: "Studio Aurora",
  document: "11.444.777/0001-61",
  name: "Marina Alves",
  email: "Marina@Aurora.com ",
  phone: "(11) 99999-8888",
  password: "Senha#2026",
  passwordConfirmation: "Senha#2026",
  segment: "BARBER",
  acceptTerms: true,
};

describe("cadastro sozinho", () => {
  it("segmento da landing", () => {
    expect(segmentFromQuery("essential")).toBe("ESSENTIAL");
    expect(segmentFromQuery("barber")).toBe("BARBER");
    expect(segmentFromQuery("salon")).toBe("SALON");
    expect(segmentFromQuery("clinical")).toBe("CLINICAL");
  });

  it("links antigos por plano; sem saber o segmento, a pessoa escolhe", () => {
    expect(segmentFromQuery("essencial")).toBe("ESSENTIAL");
    expect(segmentFromQuery("plus")).toBe("");
    expect(segmentFromQuery(undefined)).toBe("");
    expect(validateSignup({ ...valid, segment: "" })).toEqual({
      segment: "Escolha o segmento.",
    });
  });

  it("formulário válido não tem erros", () => {
    expect(validateSignup(valid)).toEqual({});
  });

  it("aponta cada campo inválido, inclusive o aceite", () => {
    const errors = validateSignup({
      ...valid,
      companyName: " ",
      document: "11.444.777/0001-00",
      email: "marina",
      phone: "9999",
      password: "curta",
      acceptTerms: false,
    });
    expect(Object.keys(errors).sort()).toEqual([
      "acceptTerms",
      "companyName",
      "document",
      "email",
      "password",
      // A senha mudou e a confirmação não: também acusa.
      "passwordConfirmation",
      "phone",
    ]);
  });

  it("a confirmação precisa repetir a senha", () => {
    expect(
      validateSignup({ ...valid, passwordConfirmation: "" })
        .passwordConfirmation,
    ).toBe("Repita a senha.");
    expect(
      validateSignup({ ...valid, passwordConfirmation: "Senha#2027" })
        .passwordConfirmation,
    ).toBe("As senhas não são iguais.");
  });

  it("envia só os caracteres que valem, com o e-mail em minúsculas", () => {
    // A confirmação não vai para a API.
    expect(toSignupInput(valid)).not.toHaveProperty("passwordConfirmation");
    expect(toSignupInput(valid)).toMatchObject({
      document: "11444777000161",
      phone: "11999998888",
      email: "marina@aurora.com",
    });
  });
});
