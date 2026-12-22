import "server-only";

import { apiFetch } from "@/services/api";
import type { Paginated } from "@/types/api";
import type {
  ClientClub,
  ClientClubPayment,
  ClientClubVisit,
  Club,
  ClubAwayMember,
  ClubCancelInput,
  ClubCancelPreview,
  ClubChangeInput,
  ClubChangePreview,
  ClubInput,
  ClubOverview,
  ClubSettings,
  ClubSubscription,
  ClubSubscriptionInput,
  ClubSubscriptionStatus,
  ClubUpdateInput,
  EligibleAppointment,
} from "@/types/club";

type PageParams = { search?: string; page: number; limit: number };

function pageQuery({ search, page, limit }: PageParams): URLSearchParams {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (search?.trim()) query.set("search", search.trim());
  return query;
}

const json = (method: "POST" | "PATCH" | "PUT", body: unknown) => ({
  method,
  body: JSON.stringify(body),
});

export function listClubs(
  params: PageParams & { isActive?: boolean },
): Promise<Paginated<Club>> {
  const query = pageQuery(params);
  if (params.isActive !== undefined) {
    query.set("isActive", String(params.isActive));
  }
  return apiFetch<Paginated<Club>>(`/clubs?${query}`);
}

export function getClub(id: string): Promise<Club> {
  return apiFetch<Club>(`/clubs/${id}`);
}

/** Cadastro; nome repetido na empresa responde 409. */
export function createClub(input: ClubInput): Promise<Club> {
  return apiFetch<Club>("/clubs", json("POST", input));
}

/** Alteração, e também inativar e reativar (`isActive`). */
export function updateClub(id: string, input: ClubUpdateInput): Promise<Club> {
  return apiFetch<Club>(`/clubs/${id}`, json("PATCH", input));
}

export function listClubSubscriptions(
  params: PageParams & { status?: ClubSubscriptionStatus; clubId?: string },
): Promise<Paginated<ClubSubscription>> {
  const query = pageQuery(params);
  if (params.status) query.set("status", params.status);
  if (params.clubId) query.set("clubId", params.clubId);
  return apiFetch<Paginated<ClubSubscription>>(`/club-subscriptions?${query}`);
}

/** Horários já marcados do cliente que o clube escolhido cobre. */
export function listEligibleAppointments(params: {
  clientId: string;
  priceId: string;
  startDate: string;
}): Promise<EligibleAppointment[]> {
  return apiFetch<EligibleAppointment[]>(
    `/club-subscriptions/eligible-appointments?${new URLSearchParams(params)}`,
  );
}

/** Inscrição; cliente que já tem clube responde 409. */
export function createClubSubscription(
  input: ClubSubscriptionInput,
): Promise<ClubSubscription> {
  return apiFetch<ClubSubscription>("/club-subscriptions", json("POST", input));
}

/** O que muda com a troca, sem gravar nada. */
export function previewClubChange(
  id: string,
  input: ClubChangeInput,
): Promise<ClubChangePreview> {
  return apiFetch<ClubChangePreview>(
    `/club-subscriptions/${id}/change-preview`,
    json("POST", input),
  );
}

/**
 * Troca de clube. Com `NOW`, responde 409 no adiantado, com mensalidade em
 * aberto ou com o mês começado hoje.
 */
export function changeClubSubscription(
  id: string,
  input: ClubChangeInput,
): Promise<ClubSubscription> {
  return apiFetch<ClubSubscription>(
    `/club-subscriptions/${id}/change`,
    json("POST", input),
  );
}

export function getClubCancelPreview(id: string): Promise<ClubCancelPreview> {
  return apiFetch<ClubCancelPreview>(
    `/club-subscriptions/${id}/cancel-preview`,
  );
}

export function cancelClubSubscription(
  id: string,
  input: ClubCancelInput,
): Promise<ClubSubscription> {
  return apiFetch<ClubSubscription>(
    `/club-subscriptions/${id}/cancel`,
    json("POST", input),
  );
}

export function getClubSettings(): Promise<ClubSettings> {
  return apiFetch<ClubSettings>("/club-settings");
}

export function updateClubSettings(input: ClubSettings): Promise<ClubSettings> {
  return apiFetch<ClubSettings>("/club-settings", json("PUT", input));
}

/** Visão geral; sem período, a API usa o mês atual. */
export function getClubOverview(params: {
  from?: string;
  to?: string;
}): Promise<ClubOverview> {
  const query = new URLSearchParams();
  if (params.from) query.set("from", params.from);
  if (params.to) query.set("to", params.to);
  return apiFetch<ClubOverview>(`/club-overview?${query}`);
}

/** Assinantes sem vir há 30 dias ou mais, do mais sumido ao menos. */
export function listClubAway(
  params: PageParams,
): Promise<Paginated<ClubAwayMember>> {
  return apiFetch<Paginated<ClubAwayMember>>(
    `/club-overview/away?${pageQuery(params)}`,
  );
}

/** O clube e a frequência do cliente, para o histórico dele. */
export function getClientClub(clientId: string): Promise<ClientClub> {
  return apiFetch<ClientClub>(`/club-subscriptions/client/${clientId}`);
}

export function listClientClubVisits(
  clientId: string,
  params: PageParams,
): Promise<Paginated<ClientClubVisit>> {
  return apiFetch<Paginated<ClientClubVisit>>(
    `/club-subscriptions/client/${clientId}/visits?${pageQuery(params)}`,
  );
}

export function listClientClubPayments(
  clientId: string,
  params: PageParams,
): Promise<Paginated<ClientClubPayment>> {
  return apiFetch<Paginated<ClientClubPayment>>(
    `/club-subscriptions/client/${clientId}/payments?${pageQuery(params)}`,
  );
}
