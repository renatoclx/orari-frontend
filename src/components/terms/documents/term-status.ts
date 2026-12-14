import type { TermStatus } from "@/types/term-document";

/** Texto de cada situação do termo enviado (igual ao da API e dos selos). */
export const TERM_STATUS_LABELS: Record<TermStatus, string> = {
  AWAITING_BOTH: "Aguardando assinaturas",
  AWAITING_PROFESSIONAL: "Aguardando assinatura do profissional",
  AWAITING_CLIENT: "Aguardando assinatura do cliente",
  SIGNED: "Assinado",
  REVOKED: "Revogado",
  CANCELLED: "Cancelado",
};

/** Cor do selo: verde só quando assinado; vermelho quando perdeu a validade. */
export function termStatusVariant(
  status: TermStatus,
): "success" | "secondary" | "destructive" {
  if (status === "SIGNED") return "success";
  if (status === "REVOKED" || status === "CANCELLED") return "destructive";
  return "secondary";
}
