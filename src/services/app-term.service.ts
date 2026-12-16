import "server-only";

import { appFetch, appFetchBytes } from "@/services/app-api";
import type {
  AppSignInput,
  AppVerifyInput,
  ClientSavedSignature,
  ClientTermDetail,
  ClientTermList,
} from "@/types/app-term";

const enc = encodeURIComponent;
const post = (body?: unknown): RequestInit => ({
  method: "POST",
  ...(body !== undefined && { body: JSON.stringify(body) }),
});

// Termos do app do cliente (sessão do app, nunca a da clínica).
export function listClientTerms(): Promise<ClientTermList> {
  return appFetch<ClientTermList>("/portal-account/terms");
}

export function getClientTerm(id: string): Promise<ClientTermDetail> {
  return appFetch<ClientTermDetail>(`/portal-account/terms/${enc(id)}`);
}

/** Confere CPF e nascimento (mesma trava de tentativas da assinatura). */
export function verifyClientTermIdentity(
  id: string,
  input: AppVerifyInput,
): Promise<{ ok: true }> {
  return appFetch<{ ok: true }>(
    `/portal-account/terms/${enc(id)}/verify-identity`,
    post(input),
  );
}

export function signClientTerm(
  id: string,
  input: AppSignInput,
): Promise<ClientTermDetail> {
  return appFetch<ClientTermDetail>(
    `/portal-account/terms/${enc(id)}/sign`,
    post(input),
  );
}

export function revokeClientTerm(id: string): Promise<ClientTermDetail> {
  return appFetch<ClientTermDetail>(
    `/portal-account/terms/${enc(id)}/revoke`,
    post(),
  );
}

/** Assinatura guardada da conta: a última usada para assinar no app. */
export function getClientSignature(): Promise<ClientSavedSignature> {
  return appFetch<ClientSavedSignature>("/portal-account/terms/my-signature");
}

export function deleteClientSignature(): Promise<void> {
  return appFetch<void>("/portal-account/terms/my-signature", {
    method: "DELETE",
  });
}

/** Comprovante de revogação (bytes, para o Route Handler); 409 se não está revogado. */
export function getClientTermRevocationPdf(id: string) {
  return appFetchBytes(`/portal-account/terms/${enc(id)}/revocation-pdf`);
}

/** PDF do termo (bytes, para o Route Handler); 409 enquanto não está pronto. */
export function getClientTermPdf(id: string) {
  return appFetchBytes(`/portal-account/terms/${enc(id)}/pdf`);
}
