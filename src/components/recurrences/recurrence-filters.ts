// Filtro de status da listagem de recorrências, lido no servidor (página) e
// trocado no navegador (barra de filtros): fica num .ts comum.

export type RecurrenceStatusFilter = "active" | "inactive" | "all";

/** Sem ?status= na URL, a lista abre nas ativas. */
export const DEFAULT_RECURRENCE_STATUS: RecurrenceStatusFilter = "active";

/** Valor da URL validado; desconhecido volta ao padrão. */
export function readRecurrenceStatus(
  value: string | string[] | undefined,
): RecurrenceStatusFilter {
  return value === "inactive" || value === "all"
    ? value
    : DEFAULT_RECURRENCE_STATUS;
}
