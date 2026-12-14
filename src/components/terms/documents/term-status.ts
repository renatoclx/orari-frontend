import type { TermDetailField, TermStatus } from "@/types/term-document";
import { formatDateOnly } from "@/utils/format";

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

/** "14/12/2026 09:30", no fuso da empresa (envio e assinaturas). */
export function formatTermDateTime(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone,
    dateStyle: "short",
    timeStyle: "short",
    hourCycle: "h23",
  })
    .format(new Date(iso))
    .replace(", ", " ");
}

/** Ainda dá para cancelar (só antes de assinado por todos). */
export const canCancelTerm = (status: TermStatus) =>
  status === "AWAITING_BOTH" ||
  status === "AWAITING_PROFESSIONAL" ||
  status === "AWAITING_CLIENT";

/** O cliente ainda não assinou: dá para colher a assinatura neste aparelho. */
export const canSignInPerson = (status: TermStatus) =>
  status === "AWAITING_BOTH" || status === "AWAITING_CLIENT";

/** Revogação só vale para termo assinado. */
export const canRevokeTerm = (status: TermStatus) => status === "SIGNED";

/** Valor do campo para exibir: a data "aaaa-mm-dd" vira dd/mm/aaaa (sem deslocar o dia). */
export function formatTermField(field: TermDetailField): string {
  return field.type === "DATE" ? formatDateOnly(field.value) : field.value;
}
