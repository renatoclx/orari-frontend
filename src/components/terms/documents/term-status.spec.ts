import { describe, expect, it } from "vitest";
import {
  TERM_STATUS_LABELS,
  termStatusVariant,
} from "@/components/terms/documents/term-status";

describe("TERM_STATUS_LABELS", () => {
  it("traz o texto de cada situação", () => {
    expect(TERM_STATUS_LABELS).toEqual({
      AWAITING_BOTH: "Aguardando assinaturas",
      AWAITING_PROFESSIONAL: "Aguardando assinatura do profissional",
      AWAITING_CLIENT: "Aguardando assinatura do cliente",
      SIGNED: "Assinado",
      REVOKED: "Revogado",
      CANCELLED: "Cancelado",
    });
  });
});

describe("termStatusVariant", () => {
  it("Assinado é verde", () => {
    expect(termStatusVariant("SIGNED")).toBe("success");
  });

  it("os três 'Aguardando' são neutros", () => {
    for (const status of [
      "AWAITING_BOTH",
      "AWAITING_PROFESSIONAL",
      "AWAITING_CLIENT",
    ] as const) {
      expect(termStatusVariant(status)).toBe("secondary");
    }
  });

  it("Revogado e Cancelado são vermelhos", () => {
    expect(termStatusVariant("REVOKED")).toBe("destructive");
    expect(termStatusVariant("CANCELLED")).toBe("destructive");
  });
});
