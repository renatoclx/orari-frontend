import "server-only";

import { apiFetch } from "@/services/api";
import type { Paginated } from "@/types/api";
import type { ServiceInput, ServiceItem } from "@/types/service";
import { appendSort, type SortState } from "@/utils/sort";

// Traz serviços ativos e inativos: o status vem de `isActive`.
/** Colunas pelas quais a listagem de serviços ordena (as mesmas da API). */
export const SERVICE_SORT_KEYS = [
  "name",
  "price",
  "duration",
  "status",
] as const;
export type ServiceSortKey = (typeof SERVICE_SORT_KEYS)[number];

type ListServicesParams = {
  /** Busca parcial pelo nome, sem diferenciar acentos nem maiúsculas. */
  name?: string;
  /** Coluna e sentido (cabeçalho da listagem); sem eles, nome A→Z. */
  sort?: SortState<ServiceSortKey>;
  page: number;
  limit: number;
};

// Traz serviços ativos e inativos (o status vem do `isActive`).
export function listServices(
  params: ListServicesParams,
): Promise<Paginated<ServiceItem>> {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });
  const name = params.name?.trim();
  if (name) query.set("name", name);

  appendSort(query, params.sort);

  return apiFetch<Paginated<ServiceItem>>(`/services?${query}`);
}

/** Cadastra o serviço; a duração é obrigatória e o preço, opcional. */
export function createService(input: ServiceInput): Promise<ServiceItem> {
  return apiFetch<ServiceItem>("/services", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/**
 * Exclusão lógica. A API recusa (409) quando o serviço tem agendamentos,
 * recorrências ou planos vinculados; nesse caso o caminho é inativar.
 */
export async function deleteService(id: string): Promise<void> {
  await apiFetch(`/services/${id}`, { method: "DELETE" });
}

/** Inativa ou ativa o serviço (campo `isActive`). */
export function setServiceActive(
  id: string,
  isActive: boolean,
): Promise<ServiceItem> {
  return apiFetch<ServiceItem>(`/services/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ isActive }),
  });
}

/** Alteração; `null` limpa descrição, preço ou cor. */
export function updateService(
  id: string,
  input: ServiceInput,
): Promise<ServiceItem> {
  return apiFetch<ServiceItem>(`/services/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

/** Profissionais que atendem o serviço (o portal do cliente mostra o serviço com ao menos um). */
export function listServiceProfessionals(
  id: string,
): Promise<{ id: string; name: string; deletedAt: string | null }[]> {
  return apiFetch(`/services/${encodeURIComponent(id)}/professionals`);
}

/** Substitui a lista de profissionais do serviço. */
export async function setServiceProfessionals(
  id: string,
  professionalIds: string[],
): Promise<void> {
  await apiFetch(`/services/${encodeURIComponent(id)}/professionals`, {
    method: "PUT",
    body: JSON.stringify({ professionalIds }),
  });
}
