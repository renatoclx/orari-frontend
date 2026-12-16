import { describe, expect, it } from "vitest";
import {
  canDownloadRevocationReceipt,
  canSignInPerson,
  formatTermField,
  TERM_STATUS_LABELS,
  termReasonLine,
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

describe("formatTermField", () => {
  it("data vira dd/mm/aaaa sem deslocar o dia; texto fica como está", () => {
    expect(
      formatTermField({ label: "Retorno", type: "DATE", value: "2026-12-01" }),
    ).toBe("01/12/2026");
    expect(
      formatTermField({ label: "Produto", type: "TEXT", value: "Botox" }),
    ).toBe("Botox");
  });
});

describe("canSignInPerson", () => {
  it("só quando falta a assinatura do cliente", () => {
    expect(canSignInPerson("AWAITING_BOTH")).toBe(true);
    expect(canSignInPerson("AWAITING_CLIENT")).toBe(true);
    expect(canSignInPerson("AWAITING_PROFESSIONAL")).toBe(false);
    expect(canSignInPerson("SIGNED")).toBe(false);
    expect(canSignInPerson("REVOKED")).toBe(false);
    expect(canSignInPerson("CANCELLED")).toBe(false);
  });
});

describe("termReasonLine", () => {
  const base = {
    status: "REVOKED" as const,
    revokedByClient: false,
    cancelReason: null,
    revokeReason: null,
    cancelledAt: null,
    revokedAt: null,
  };

  it("revogado pelo cliente no app não mostra motivo", () => {
    const line = termReasonLine(
      { ...base, revokedByClient: true, revokedAt: "2026-12-14T12:30:00Z" },
      "America/Sao_Paulo",
    );
    expect(line).toBe("Revogado pelo cliente no app em 14/12/2026 09:30.");
  });

  it("revogado pelo painel mostra o motivo", () => {
    const line = termReasonLine(
      { ...base, revokeReason: "Erro", revokedAt: "2026-12-14T12:30:00Z" },
      "America/Sao_Paulo",
    );
    expect(line).toBe("Revogado em 14/12/2026 09:30. Motivo: Erro");
  });

  it("cancelado mostra o motivo; sem motivo não mostra nada", () => {
    expect(
      termReasonLine(
        {
          ...base,
          status: "CANCELLED",
          cancelReason: "Enviado errado",
          cancelledAt: "2026-12-14T12:30:00Z",
        },
        "America/Sao_Paulo",
      ),
    ).toBe("Cancelado em 14/12/2026 09:30. Motivo: Enviado errado");
    expect(termReasonLine({ ...base, status: "SIGNED" }, "UTC")).toBeNull();
  });
});

describe("canDownloadRevocationReceipt", () => {
  it("só termo revogado com o PDF assinado pronto (a API usa o código dele)", () => {
    expect(canDownloadRevocationReceipt("REVOKED", true)).toBe(true);
    expect(canDownloadRevocationReceipt("REVOKED", false)).toBe(false);
    expect(canDownloadRevocationReceipt("SIGNED", true)).toBe(false);
    expect(canDownloadRevocationReceipt("CANCELLED", true)).toBe(false);
  });
});
