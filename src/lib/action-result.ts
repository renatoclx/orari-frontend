import { ApiError } from "@/services/api";

/** Falha de uma Server Action, pronta para a tela mostrar. */
export type ActionFailure<Field extends string = string> = {
  ok: false;
  message: string;
  /** Campo do formulário a que o erro se refere, quando houver. */
  field?: Field;
  /** Chaves de dados faltando (erro do envio de termos); ver SendTermsForm. */
  missingFields?: string[];
  /** Motivo de negócio devolvido pela API (ex.: DOCUMENT_MISMATCH, LOCKED). */
  reason?: string;
};

/**
 * Transforma o erro de uma chamada à API em falha de ação. Erros inesperados
 * (e o redirect do Next, que também é lançado como erro) são relançados.
 *
 * `conflictField`: campo que recebe a mensagem quando a API responde 409
 * (ex.: documento ou nome já existente).
 */
export function failureFrom<Field extends string>(
  error: unknown,
  conflictField?: Field,
): ActionFailure<Field> {
  if (!(error instanceof ApiError)) throw error;

  // Só aceita lista de textos: o corpo vem da rede.
  const missing = (error.body as { missingFields?: unknown } | undefined)
    ?.missingFields;
  const missingFields =
    Array.isArray(missing) && missing.every((key) => typeof key === "string")
      ? (missing as string[])
      : undefined;

  // O motivo vem da rede: só vale se for texto.
  const reason = (error.body as { reason?: unknown } | undefined)?.reason;

  return {
    ok: false,
    message: error.message,
    ...(typeof reason === "string" && { reason }),
    ...(missingFields && { missingFields }),
    ...(error.status === 409 && conflictField && { field: conflictField }),
  };
}
