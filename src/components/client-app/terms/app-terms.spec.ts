import { describe, expect, it } from "vitest";
import {
  homeTermsText,
  termActions,
  termBadge,
  termsCount,
  termRevokedLabel,
  termSentLabel,
} from "./app-terms";

describe("termBadge", () => {
  it("usa os textos e as cores das situações do painel", () => {
    expect(termBadge("SIGNED")).toEqual({
      label: "Assinado",
      variant: "success",
    });
    expect(termBadge("AWAITING_CLIENT")).toEqual({
      label: "Aguardando assinatura do cliente",
      variant: "secondary",
    });
    expect(termBadge("REVOKED").variant).toBe("destructive");
  });
});

describe("termsCount", () => {
  it("concorda com o número", () => {
    expect(termsCount(1)).toBe("1 documento");
    expect(termsCount(2)).toBe("2 documentos");
  });
});

describe("homeTermsText", () => {
  it("monta o texto do card do Início", () => {
    expect(homeTermsText(1)).toBe("Você tem 1 documento para assinar");
    expect(homeTermsText(3)).toBe("Você tem 3 documentos para assinar");
  });
});

describe("termSentLabel", () => {
  it("mostra a data do envio no fuso do Brasil", () => {
    // 01h UTC ainda é o dia anterior em Brasília.
    expect(termSentLabel("2026-12-14T01:00:00.000Z")).toBe(
      "Enviado em 13/12/2026",
    );
  });
});

describe("termRevokedLabel", () => {
  it("mostra a data da revogação no fuso do Brasil", () => {
    expect(termRevokedLabel("2026-12-14T01:00:00.000Z")).toBe(
      "Revogado por você em 13/12/2026",
    );
  });
});

describe("termActions", () => {
  const base = {
    status: "SIGNED" as const,
    pdfReady: true,
    cancelled: false,
    canSign: false,
    canRevoke: true,
  };

  it("termo cancelado não tem nenhuma ação (mesmo que a API mande)", () => {
    expect(termActions({ ...base, cancelled: true, canSign: true })).toEqual({
      sign: false,
      download: false,
      generating: false,
      revoke: false,
      revocationReceipt: false,
    });
  });

  it("pendente: só assinar", () => {
    expect(
      termActions({
        ...base,
        status: "AWAITING_CLIENT",
        canSign: true,
        canRevoke: false,
        pdfReady: false,
      }),
    ).toEqual({
      sign: true,
      download: false,
      generating: false,
      revoke: false,
      revocationReceipt: false,
    });
  });

  it("assinado com PDF: baixar e revogar", () => {
    expect(termActions(base)).toEqual({
      sign: false,
      download: true,
      generating: false,
      revoke: true,
      revocationReceipt: false,
    });
  });

  it("revogado sem PDF pronto: nada a baixar nem 'gerando'", () => {
    expect(
      termActions({
        ...base,
        status: "REVOKED",
        canRevoke: false,
        pdfReady: false,
      }),
    ).toEqual({
      sign: false,
      download: false,
      generating: false,
      revoke: false,
      revocationReceipt: false,
    });
  });

  it("assinado sem PDF ainda: gerando", () => {
    expect(termActions({ ...base, pdfReady: false })).toEqual({
      sign: false,
      download: false,
      generating: true,
      revoke: true,
      revocationReceipt: false,
    });
  });

  it("revogado com PDF: baixar o documento e o comprovante de revogação", () => {
    expect(
      termActions({ ...base, status: "REVOKED", canRevoke: false }),
    ).toEqual({
      sign: false,
      download: true,
      generating: false,
      revoke: false,
      revocationReceipt: true,
    });
  });
});
