import "server-only";

import { apiFetch, apiFetchBytes } from "@/services/api";
import type { Paginated } from "@/types/api";
import type {
  ListTermsParams,
  MergedField,
  PreviewTermsInput,
  SendTermsInput,
  SendTermsResult,
  SignInPersonInput,
  TermDetail,
  VerifyIdentityInput,
  TermListItem,
  TermPreviewResult,
  TermSignatureStyle,
} from "@/types/term-document";

const enc = encodeURIComponent;
const post = (body?: unknown): RequestInit => ({
  method: "POST",
  ...(body !== undefined && { body: JSON.stringify(body) }),
});

/** Campos do atendimento dos modelos escolhidos, já sem repetição. */
export function getMergedFields(ids: string[]): Promise<MergedField[]> {
  const query = new URLSearchParams({ ids: ids.join(",") });
  return apiFetch<MergedField[]>(`/term-templates/merged-fields?${query}`);
}

export function previewTerms(
  input: PreviewTermsInput,
): Promise<TermPreviewResult> {
  return apiFetch<TermPreviewResult>("/terms/preview", post(input));
}

export function sendTerms(input: SendTermsInput): Promise<SendTermsResult> {
  return apiFetch<SendTermsResult>("/terms", post(input));
}

export function listTerms(
  params: ListTermsParams,
): Promise<Paginated<TermListItem>> {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });
  if (params.clientId) query.set("clientId", params.clientId);
  if (params.status) query.set("status", params.status);
  if (params.from) query.set("from", params.from);
  if (params.to) query.set("to", params.to);
  if (params.batchId) query.set("batchId", params.batchId);
  return apiFetch<Paginated<TermListItem>>(`/terms?${query}`);
}

export function getTerm(id: string): Promise<TermDetail> {
  return apiFetch<TermDetail>(`/terms/${enc(id)}`);
}

export function signAsProfessional(id: string): Promise<TermDetail> {
  return apiFetch<TermDetail>(`/terms/${enc(id)}/sign-professional`, post());
}

export function signInPerson(
  id: string,
  input: SignInPersonInput,
): Promise<TermDetail> {
  return apiFetch<TermDetail>(`/terms/${enc(id)}/sign-in-person`, post(input));
}

/** Confere CPF e nascimento antes de o cliente assinar (mesma trava de tentativas da assinatura). */
export function verifyIdentity(
  id: string,
  input: VerifyIdentityInput,
): Promise<{ ok: true }> {
  return apiFetch<{ ok: true }>(
    `/terms/${enc(id)}/verify-identity`,
    post(input),
  );
}

export function cancelTerm(id: string, reason: string): Promise<TermDetail> {
  return apiFetch<TermDetail>(`/terms/${enc(id)}/cancel`, post({ reason }));
}

export function revokeTerm(id: string, reason: string): Promise<TermDetail> {
  return apiFetch<TermDetail>(`/terms/${enc(id)}/revoke`, post({ reason }));
}

/** Gera o PDF de novo quando a geração falhou (409 se não for o caso). */
export function retryTermPdf(id: string): Promise<TermDetail> {
  return apiFetch<TermDetail>(`/terms/${enc(id)}/pdf/retry`, post());
}

/** PDF do termo assinado (bytes, para um Route Handler); antes de pronto a API responde 409. */
export function getTermPdf(id: string) {
  return apiFetchBytes(`/terms/${enc(id)}/pdf`);
}

/** Comprovante de revogação em PDF (bytes, para um Route Handler); 409 se não está revogado. */
export function getTermRevocationPdf(id: string) {
  return apiFetchBytes(`/terms/${enc(id)}/revocation-pdf`);
}

/** Assinatura salva do usuário logado; `image` e `style` são null enquanto não cadastrou. */
export type MySignature = {
  image: string | null;
  style: TermSignatureStyle | null;
};

export function getMySignature(): Promise<MySignature> {
  return apiFetch<MySignature>("/terms/my-signature");
}

export function saveMySignature(
  image: string,
  style: TermSignatureStyle,
): Promise<void> {
  return apiFetch<void>("/terms/my-signature", {
    method: "PUT",
    body: JSON.stringify({ image, style }),
  });
}
