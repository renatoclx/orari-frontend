import { isUuid } from "@/lib/uuid";
import type { TermStatus } from "@/types/term-document";
import { TERM_STATUS_LABELS } from "@/components/terms/documents/term-status";
import { dayBounds, isDateString } from "@/utils/time";

/** Filtros da listagem, como vêm da URL ("aaaa-mm-dd" nas datas). */
export type TermFilters = {
  clientId?: string;
  status?: TermStatus;
  from?: string;
  to?: string;
  /** Termos enviados juntos, no mesmo envio (vem do fim do "Enviar termos"). */
  batchId?: string;
  page: number;
};

const single = (value: string | string[] | undefined) =>
  typeof value === "string" ? value : undefined;

/** ?cliente=, ?situacao=, ?de=, ?ate=, ?lote= e ?page=; valor inválido é ignorado. */
export function parseTermFilters(
  searchParams: Record<string, string | string[] | undefined>,
): TermFilters {
  const clientId = single(searchParams.cliente);
  const status = single(searchParams.situacao);
  const from = single(searchParams.de);
  const to = single(searchParams.ate);
  const batchId = single(searchParams.lote);
  return {
    clientId: clientId && isUuid(clientId) ? clientId : undefined,
    status: (Object.keys(TERM_STATUS_LABELS) as TermStatus[]).find(
      (item) => item === status,
    ),
    from: from && isDateString(from) ? from : undefined,
    to: to && isDateString(to) ? to : undefined,
    batchId: batchId && isUuid(batchId) ? batchId : undefined,
    page: Math.max(1, Number(single(searchParams.page)) || 1),
  };
}

/** Querystring dos filtros (sem a página), só com o que foi escolhido. */
export function termQuery(
  filters: Omit<TermFilters, "page">,
): Record<string, string> {
  return {
    ...(filters.clientId && { cliente: filters.clientId }),
    ...(filters.status && { situacao: filters.status }),
    ...(filters.from && { de: filters.from }),
    ...(filters.to && { ate: filters.to }),
    ...(filters.batchId && { lote: filters.batchId }),
  };
}

/**
 * Período para a API: do início do dia inicial ao último instante do dia final,
 * no fuso da empresa (a API lê data e hora completas e inclui as duas pontas).
 */
export function termPeriod(
  filters: Pick<TermFilters, "from" | "to">,
  timeZone: string,
): { from?: string; to?: string } {
  return {
    from: filters.from
      ? dayBounds(filters.from, timeZone).from.toISOString()
      : undefined,
    to: filters.to
      ? new Date(dayBounds(filters.to, timeZone).to.getTime() - 1).toISOString()
      : undefined,
  };
}
