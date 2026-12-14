import { isValidCpf } from "@/utils/document";

export type IdentityErrors = { document?: string; birthDate?: string };

/** Erros de preenchimento, antes de gastar uma tentativa na API. */
export function validateIdentity(
  document: string,
  birthDate: string,
): IdentityErrors {
  const errors: IdentityErrors = {};
  if (!document) errors.document = "Informe o CPF.";
  else if (!isValidCpf(document))
    errors.document = "CPF inválido. Confira os números.";
  if (!birthDate) errors.birthDate = "Informe a data de nascimento.";
  return errors;
}

// Recusas de identidade (dados errados ou bloqueio) levam de volta ao passo 2.
const IDENTITY_REASONS = ["DOCUMENT_MISMATCH", "BIRTH_DATE_MISMATCH", "LOCKED"];

export const isIdentityReason = (reason?: string) =>
  reason !== undefined && IDENTITY_REASONS.includes(reason);
