import "server-only";

import { proFetch } from "@/services/app-pro-api";
import type {
  AppTermDetail,
  ProMySignature,
  ProTermList,
} from "@/types/app-term";
import type { TermSignatureStyle } from "@/types/term-document";

const enc = encodeURIComponent;

// Termos do app do profissional (token do app, nunca o do painel).
export function listProTerms(): Promise<ProTermList> {
  return proFetch<ProTermList>("/professional-app/terms");
}

export function getProTerm(id: string): Promise<AppTermDetail> {
  return proFetch<AppTermDetail>(`/professional-app/terms/${enc(id)}`);
}

export function signProTerm(id: string): Promise<AppTermDetail> {
  return proFetch<AppTermDetail>(`/professional-app/terms/${enc(id)}/sign`, {
    method: "POST",
  });
}

export function getProMySignature(): Promise<ProMySignature> {
  return proFetch<ProMySignature>("/professional-app/my-signature");
}

export function saveProMySignature(
  image: string,
  style: TermSignatureStyle,
): Promise<ProMySignature> {
  return proFetch<ProMySignature>("/professional-app/my-signature", {
    method: "PUT",
    body: JSON.stringify({ image, style }),
  });
}
