import "server-only";

import { apiFetch } from "@/services/api";
import type { Paginated } from "@/types/api";
import type {
  PayableApiStatus,
  PayableCommission,
  PayableInput,
  PayableItem,
  PayableSummary,
} from "@/types/payable";
import { appendSort, type SortState } from "@/utils/sort";

type PayableFilters = {
  payeeId?: string;
  categoryId?: string;
  dueFrom?: string;
  dueTo?: string;
};

function filtersQuery(filters: PayableFilters) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) query.set(key, value);
  }
  return query;
}

/** Atrasado, a vencer e pago com os mesmos filtros da lista. */
export function getPayableSummary(
  filters: PayableFilters,
): Promise<PayableSummary> {
  const query = filtersQuery(filters).toString();
  return apiFetch<PayableSummary>(
    `/payables/summary${query ? `?${query}` : ""}`,
  );
}

/** Comissões em aberto por profissional (todas, ou só a do favorecido). */
export function getPayableCommissions(
  payeeId?: string,
): Promise<PayableCommission[]> {
  const query = payeeId ? `?payeeId=${encodeURIComponent(payeeId)}` : "";
  return apiFetch<PayableCommission[]>(`/payables/commissions${query}`);
}

/** Colunas pelas quais a listagem de contas a pagar ordena (as mesmas da API). */
export const PAYABLE_SORT_KEYS = [
  "dueDate",
  "description",
  "payee",
  "category",
  "amount",
  "paidAt",
] as const;
export type PayableSortKey = (typeof PAYABLE_SORT_KEYS)[number];

export function listPayables(
  params: PayableFilters & {
    status: PayableApiStatus;
    /** Coluna escolhida no cabeçalho; sem ela, a API ordena pela situação. */
    sort?: SortState<PayableSortKey>;
    page: number;
    limit: number;
  },
): Promise<Paginated<PayableItem>> {
  const query = filtersQuery(params);
  query.set("status", params.status);
  query.set("page", String(params.page));
  query.set("limit", String(params.limit));
  appendSort(query, params.sort);
  return apiFetch<Paginated<PayableItem>>(`/payables?${query}`);
}

export async function createPayable(input: PayableInput): Promise<void> {
  await apiFetch("/payables", { method: "POST", body: JSON.stringify(input) });
}

/** Altera só esta conta (pendente). */
export async function updatePayable(
  id: string,
  input: Omit<PayableInput, "repeat" | "paid">,
): Promise<void> {
  await apiFetch(`/payables/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function settlePayables(input: {
  ids: string[];
  paidAt: string;
  paymentMethodId: string;
}): Promise<void> {
  await apiFetch("/payables/settle", {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function cancelPayable(id: string): Promise<void> {
  await apiFetch(`/payables/${id}/cancel`, { method: "PATCH" });
}

export async function deletePayable(id: string): Promise<void> {
  await apiFetch(`/payables/${id}`, { method: "DELETE" });
}
