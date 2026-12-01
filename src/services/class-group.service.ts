import "server-only";

import { apiFetch } from "@/services/api";
import type { Paginated } from "@/types/api";
import type {
  ClassGroupInput,
  ClassGroupMember,
  ClassGroupItem,
  ClassGroupUpdate,
} from "@/types/class-group";
import { appendSort, type SortState } from "@/utils/sort";

/** Colunas pelas quais a listagem de turmas ordena (as mesmas da API). */
export const CLASS_GROUP_SORT_KEYS = [
  "name",
  "service",
  "professional",
  "capacity",
  "status",
] as const;
export type ClassGroupSortKey = (typeof CLASS_GROUP_SORT_KEYS)[number];

type ListClassGroupsParams = {
  /** Busca parcial pelo nome, sem diferenciar acentos nem maiúsculas. */
  name?: string;
  /** Sem ele, vêm ativas e inativas. */
  isActive?: boolean;
  /** Só as turmas deste serviço. */
  serviceId?: string;
  /** Coluna e sentido (cabeçalho da listagem); sem eles, nome A→Z. */
  sort?: SortState<ClassGroupSortKey>;
  page: number;
  limit: number;
};

// Turmas da empresa, por nome ou pela coluna escolhida (só ADMIN).
export function listClassGroups(
  params: ListClassGroupsParams,
): Promise<Paginated<ClassGroupItem>> {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });
  const name = params.name?.trim();
  if (name) query.set("name", name);
  if (params.isActive !== undefined)
    query.set("isActive", String(params.isActive));
  if (params.serviceId) query.set("serviceId", params.serviceId);
  appendSort(query, params.sort);

  return apiFetch<Paginated<ClassGroupItem>>(`/class-groups?${query}`);
}

/**
 * Cadastra a turma. A API confere o serviço (ativo, aceita turma), o
 * profissional, o funcionamento e a sobreposição dos horários.
 */
export function createClassGroup(
  input: ClassGroupInput,
): Promise<ClassGroupItem> {
  return apiFetch<ClassGroupItem>("/class-groups", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/** Altera nome, vagas ou situação; reativar confere de novo os horários. */
export function updateClassGroup(
  id: string,
  input: ClassGroupUpdate,
): Promise<ClassGroupItem> {
  return apiFetch<ClassGroupItem>(`/class-groups/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

/**
 * Exclusão definitiva: só da turma inativa sem alunos nem sessões; nos demais
 * casos a API responde 409 com o motivo.
 */
export function deleteClassGroup(id: string): Promise<void> {
  return apiFetch<void>(`/class-groups/${id}`, { method: "DELETE" });
}

/** Alunos fixos da turma: recorrências e planos ativos nela, sem saída. */
export function listClassGroupMembers(id: string): Promise<ClassGroupMember[]> {
  return apiFetch<ClassGroupMember[]>(`/class-groups/${id}/members`);
}
