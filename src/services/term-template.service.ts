import "server-only";

import { apiFetch } from "@/services/api";
import type { Paginated } from "@/types/api";
import type {
  TermTemplateInput,
  TermTemplateItem,
  TermTemplateUpdateInput,
} from "@/types/term";
import {
  appendSort,
  type NameStatusSortKey,
  type SortState,
} from "@/utils/sort";

type ListTermTemplatesParams = {
  /** Busca parcial pelo nome, sem diferenciar acentos nem maiúsculas. */
  name?: string;
  isActive?: boolean;
  /** Coluna e sentido (cabeçalho da listagem); sem eles, nome A→Z. */
  sort?: SortState<NameStatusSortKey>;
  page: number;
  limit: number;
};

/** Modelos de termo ativos e inativos (o status vem de `isActive`). */
export function listTermTemplates(
  params: ListTermTemplatesParams,
): Promise<Paginated<TermTemplateItem>> {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });
  const name = params.name?.trim();
  if (name) query.set("name", name);
  if (params.isActive !== undefined) {
    query.set("isActive", String(params.isActive));
  }
  appendSort(query, params.sort);
  return apiFetch<Paginated<TermTemplateItem>>(`/term-templates?${query}`);
}

export function getTermTemplate(id: string): Promise<TermTemplateItem> {
  return apiFetch<TermTemplateItem>(
    `/term-templates/${encodeURIComponent(id)}`,
  );
}

/** Cadastro; nome repetido na empresa responde 409. */
export function createTermTemplate(
  input: TermTemplateInput,
): Promise<TermTemplateItem> {
  return apiFetch<TermTemplateItem>("/term-templates", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/** Alteração parcial. Enviar o conteúdo (título, texto, campos e itens) cria nova versão. */
export function updateTermTemplate(
  id: string,
  input: TermTemplateUpdateInput,
): Promise<TermTemplateItem> {
  return apiFetch<TermTemplateItem>(
    `/term-templates/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    },
  );
}
