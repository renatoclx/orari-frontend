import { DEFAULT_TIME_ZONE } from "@/components/client-app/client-app";
import {
  canDownloadRevocationReceipt,
  TERM_STATUS_LABELS,
  termStatusVariant,
} from "@/components/terms/documents/term-status";
import type { ClientTermDetail } from "@/types/app-term";
import type { TermStatus } from "@/types/term-document";

// Regras puras dos termos no app do cliente (sem React): rótulos, contagens e
// quais botões o detalhe mostra.

/** Texto e cor do selo: os mesmos das situações do painel. */
export function termBadge(status: TermStatus) {
  return {
    label: TERM_STATUS_LABELS[status],
    variant: termStatusVariant(status),
  };
}

/** "1 termo" / "2 termos". */
export const termsCount = (n: number) =>
  `${n} ${n === 1 ? "documento" : "documentos"}`;

/** Texto do card do Início. */
export const homeTermsText = (n: number) =>
  `Você tem ${termsCount(n)} para assinar`;

/** "Enviado em 13/12/2026" (data no fuso do Brasil, onde estão os locais). */
export function termSentLabel(sentAt: string): string {
  const date = new Intl.DateTimeFormat("pt-BR", {
    timeZone: DEFAULT_TIME_ZONE,
  }).format(new Date(sentAt));
  return `Enviado em ${date}`;
}

/** "Revogado por você em 13/12/2026" (mesmo fuso do "Enviado em"). */
export function termRevokedLabel(revokedAt: string): string {
  const date = new Intl.DateTimeFormat("pt-BR", {
    timeZone: DEFAULT_TIME_ZONE,
  }).format(new Date(revokedAt));
  return `Revogado por você em ${date}`;
}

/**
 * Botões do detalhe. Termo cancelado nunca tem ação, mesmo que a API mande
 * `canSign` (a API também recusa a assinatura com 409).
 */
export function termActions(
  term: Pick<
    ClientTermDetail,
    "status" | "pdfReady" | "cancelled" | "canSign" | "canRevoke"
  >,
) {
  if (term.cancelled || term.status === "CANCELLED") {
    return {
      sign: false,
      download: false,
      generating: false,
      revoke: false,
      revocationReceipt: false,
    };
  }
  const signed = term.status === "SIGNED";
  // O revogado também baixa o documento (a API entrega o PDF).
  const hasDocument = signed || term.status === "REVOKED";
  return {
    sign: term.canSign,
    download: hasDocument && term.pdfReady,
    // O PDF é gerado depois da assinatura: enquanto isso, botão desativado.
    generating: signed && !term.pdfReady,
    revoke: term.canRevoke,
    revocationReceipt: canDownloadRevocationReceipt(term.status, term.pdfReady),
  };
}
