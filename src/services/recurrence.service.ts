import "server-only";

import { apiFetch } from "@/services/api";
import type { Paginated } from "@/types/api";
import { appendSort, type SortState } from "@/utils/sort";
import type { AppointmentItem } from "@/types/appointment";
import type {
  NewRecurrenceInput,
  RecurrenceDay,
  RecurrenceItem,
  RecurrenceSession,
} from "@/types/recurrence";

// A API devolve as datas de calendário como instante ("2026-10-08T00:00:00.000Z");
// a tela trabalha com "aaaa-mm-dd".
type RecurrenceResponse = Omit<RecurrenceItem, "startDate" | "endDate"> & {
  startDate: string;
  endDate: string;
};

const toDay = (value: string) => value.slice(0, 10);

function toItem(response: RecurrenceResponse): RecurrenceItem {
  return {
    ...response,
    startDate: toDay(response.startDate),
    endDate: toDay(response.endDate),
  };
}

/** Colunas pelas quais a listagem de recorrências ordena (as mesmas da API). */
export const RECURRENCE_SORT_KEYS = [
  "client",
  "professional",
  "service",
  "period",
  "status",
] as const;
export type RecurrenceSortKey = (typeof RECURRENCE_SORT_KEYS)[number];

type ListRecurrencesParams = {
  professionalId?: string;
  clientId?: string;
  isActive?: boolean;
  /** Sem ordem, a API ordena pela data inicial. */
  sort?: SortState<RecurrenceSortKey>;
  page: number;
  limit: number;
};

/** Recorrências ativas e canceladas (o status vem de `isActive`), na ordem pedida. */
export async function listRecurrences(
  params: ListRecurrencesParams,
): Promise<Paginated<RecurrenceItem>> {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });
  if (params.professionalId) query.set("professionalId", params.professionalId);
  if (params.clientId) query.set("clientId", params.clientId);
  if (params.isActive !== undefined) {
    query.set("isActive", String(params.isActive));
  }
  appendSort(query, params.sort);

  const result = await apiFetch<Paginated<RecurrenceResponse>>(
    `/recurring-appointments?${query}`,
  );
  return { ...result, items: result.items.map(toItem) };
}

export async function getRecurrence(id: string): Promise<RecurrenceItem> {
  return toItem(
    await apiFetch<RecurrenceResponse>(`/recurring-appointments/${id}`),
  );
}

// Máximo que a API aceita por página.
const PAGE_SIZE = 100;

/**
 * Sessões (agendamentos) geradas pela recorrência, em ordem cronológica.
 * Percorre as páginas: uma recorrência de 12 meses passa de 100 sessões.
 */
export async function listRecurrenceSessions(
  id: string,
): Promise<RecurrenceSession[]> {
  const items: AppointmentItem[] = [];

  for (let page = 1; ; page++) {
    const query = new URLSearchParams({
      recurringAppointmentId: id,
      page: String(page),
      limit: String(PAGE_SIZE),
    });
    const result = await apiFetch<Paginated<AppointmentItem>>(
      `/appointments?${query}`,
    );
    items.push(...result.items);
    if (items.length >= result.total || result.items.length === 0) break;
  }

  return items
    .map(({ id, startAt, endAt, status, classSession, cancelReason }) => ({
      id,
      startAt,
      endAt,
      status,
      classSessionId: classSession?.id ?? null,
      cancelReason,
    }))
    .sort((a, b) => a.startAt.localeCompare(b.startAt));
}

/**
 * Cria a recorrência e gera as sessões (tudo ou nada). Conflito responde 409
 * com a data e o horário que causaram o problema.
 */
export async function createRecurrence(
  input: NewRecurrenceInput,
): Promise<RecurrenceItem> {
  return toItem(
    await apiFetch<RecurrenceResponse>("/recurring-appointments", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  );
}

/**
 * Troca de turma (só ADMIN): as aulas futuras vão para outra turma do mesmo
 * serviço, nos dias novos da mesma semana (tudo ou nada; o erro diz a data).
 */
export async function changeClassGroup(
  id: string,
  input: { classGroupId: string; days: RecurrenceDay[]; from?: string },
): Promise<void> {
  await apiFetch(`/recurring-appointments/${id}/change-class`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

/**
 * Agenda de plano: os dias escolhidos deixam de ser fixos e passam a ser a
 * combinar (as aulas futuras deles são canceladas; a cota semanal cresce).
 */
export async function releaseToFlexible(
  id: string,
  days: RecurrenceDay[],
): Promise<void> {
  await apiFetch(`/recurring-appointments/${id}/release-to-flexible`, {
    method: "PATCH",
    body: JSON.stringify({ days }),
  });
}

/**
 * Agenda a combinar de plano: parte da cota vira dias fixos a partir de hoje
 * (numa turma ou em horário livre); a cota diminui o mesmo tanto.
 */
export async function fixFlexibleDays(
  id: string,
  input: {
    professionalId: string;
    classGroupId?: string;
    days: RecurrenceDay[];
  },
): Promise<void> {
  await apiFetch(`/recurring-appointments/${id}/fix-days`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

/**
 * Cancela a recorrência: as sessões futuras que não começaram são canceladas.
 * A de um pacote só é encerrada pelo cancelamento da contratação (400).
 */
export async function cancelRecurrence(id: string): Promise<void> {
  await apiFetch(`/recurring-appointments/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ isActive: false }),
  });
}

/** `null` remove a observação. */
export async function updateRecurrenceNote(
  id: string,
  note: string | null,
): Promise<void> {
  await apiFetch(`/recurring-appointments/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ note }),
  });
}

export async function cancelRecurrenceSession(
  id: string,
  sessionId: string,
): Promise<void> {
  await apiFetch(
    `/recurring-appointments/${id}/appointments/${sessionId}/cancel`,
    { method: "PATCH" },
  );
}

/** Remanejamento: só o início muda; o fim vem da duração do serviço. */
export async function rescheduleRecurrenceSession(
  id: string,
  sessionId: string,
  startAt: string,
): Promise<void> {
  await apiFetch(
    `/recurring-appointments/${id}/appointments/${sessionId}/reschedule`,
    { method: "PATCH", body: JSON.stringify({ startAt }) },
  );
}

/**
 * Saída da turma: grava a data e o motivo e cancela as aulas futuras na turma.
 * A recorrência avulsa é encerrada; a de plano continua (as aulas ficam para
 * reposição).
 */
export async function leaveClassGroup(
  id: string,
  note?: string,
): Promise<void> {
  await apiFetch(`/recurring-appointments/${id}/leave-class`, {
    method: "PATCH",
    body: JSON.stringify(note ? { note } : {}),
  });
}

/**
 * Reposição (ou remanejamento) numa sessão de turma do mesmo serviço: a aula
 * entra na sessão com o profissional da turma. A API confere a vaga.
 */
export async function replaceInClassGroup(
  id: string,
  sessionId: string,
  classGroupId: string,
  startAt: string,
): Promise<void> {
  await apiFetch(
    `/recurring-appointments/${id}/appointments/${sessionId}/replace-in-class`,
    { method: "PATCH", body: JSON.stringify({ classGroupId, startAt }) },
  );
}
