"use server";

import { revalidatePath } from "next/cache";
import { failureFrom, type ActionFailure } from "@/lib/action-result";
import { isUuid } from "@/lib/uuid";
import {
  cancelTerm,
  getMergedFields,
  getMySignature,
  getTerm,
  listTerms,
  previewTerms,
  retryTermPdf,
  revokeTerm,
  saveMySignature,
  sendTerms,
  signAsProfessional,
  signInPerson,
  verifyIdentity,
} from "@/services/term.service";
import type { MySignature } from "@/services/term.service";
import type {
  ListTermsParams,
  MergedField,
  PreviewTermsInput,
  SendTermsInput,
  SendTermsResult,
  SignInPersonInput,
  TermDetail,
  TermListItem,
  TermPreviewItem,
  TermSignatureStyle,
  VerifyIdentityInput,
} from "@/types/term-document";
import type { Paginated } from "@/types/api";

const PATH = "/termos";
const INVALID: ActionFailure = { ok: false, message: "Pedido inválido." };

// Os ids vêm do navegador: fora do formato, nem chegam à API.
const allUuid = (...ids: string[]) => ids.every(isUuid);

/** Roda a chamada e devolve o erro da API como falha da ação. */
async function run<T extends object>(
  call: () => Promise<T>,
  onOk?: () => void,
): Promise<({ ok: true } & T) | ActionFailure> {
  try {
    const result = await call();
    onOk?.();
    return { ok: true, ...result };
  } catch (error) {
    return failureFrom(error);
  }
}

const refresh = () => revalidatePath(PATH);

export async function getMergedFieldsAction(
  ids: string[],
): Promise<{ ok: true; fields: MergedField[] } | ActionFailure> {
  if (!allUuid(...ids)) return INVALID;
  return run(async () => ({ fields: await getMergedFields(ids) }));
}

export async function previewTermsAction(
  input: PreviewTermsInput,
): Promise<{ ok: true; items: TermPreviewItem[] } | ActionFailure> {
  if (!allUuid(input.clientId, input.professionalId, ...input.templateIds)) {
    return INVALID;
  }
  return run(async () => ({ items: await previewTerms(input) }));
}

export async function sendTermsAction(
  input: SendTermsInput,
): Promise<({ ok: true } & SendTermsResult) | ActionFailure> {
  if (!allUuid(input.clientId, input.professionalId, ...input.templateIds)) {
    return INVALID;
  }
  return run(() => sendTerms(input), refresh);
}

export async function listTermsAction(
  params: ListTermsParams,
): Promise<({ ok: true } & Paginated<TermListItem>) | ActionFailure> {
  if (params.clientId && !isUuid(params.clientId)) return INVALID;
  if (params.batchId && !isUuid(params.batchId)) return INVALID;
  return run(() => listTerms(params));
}

export async function getTermAction(
  id: string,
): Promise<{ ok: true; term: TermDetail } | ActionFailure> {
  if (!isUuid(id)) return INVALID;
  return run(async () => ({ term: await getTerm(id) }));
}

export async function signAsProfessionalAction(
  id: string,
): Promise<{ ok: true; term: TermDetail } | ActionFailure> {
  if (!isUuid(id)) return INVALID;
  return run(async () => ({ term: await signAsProfessional(id) }), refresh);
}

export async function signInPersonAction(
  id: string,
  input: SignInPersonInput,
): Promise<{ ok: true; term: TermDetail } | ActionFailure> {
  if (!isUuid(id)) return INVALID;
  return run(async () => ({ term: await signInPerson(id, input) }), refresh);
}

export async function verifyIdentityAction(
  id: string,
  input: VerifyIdentityInput,
): Promise<{ ok: true } | ActionFailure> {
  if (!isUuid(id)) return INVALID;
  // Só confere: não altera o termo, então não há o que revalidar.
  return run(async () => {
    await verifyIdentity(id, input);
    return {};
  });
}

export async function cancelTermAction(
  id: string,
  reason: string,
): Promise<{ ok: true; term: TermDetail } | ActionFailure> {
  if (!isUuid(id)) return INVALID;
  return run(async () => ({ term: await cancelTerm(id, reason) }), refresh);
}

export async function revokeTermAction(
  id: string,
  reason: string,
): Promise<{ ok: true; term: TermDetail } | ActionFailure> {
  if (!isUuid(id)) return INVALID;
  return run(async () => ({ term: await revokeTerm(id, reason) }), refresh);
}

export async function retryTermPdfAction(
  id: string,
): Promise<{ ok: true; term: TermDetail } | ActionFailure> {
  if (!isUuid(id)) return INVALID;
  return run(async () => ({ term: await retryTermPdf(id) }), refresh);
}

export async function getMySignatureAction(): Promise<
  ({ ok: true } & MySignature) | ActionFailure
> {
  return run(() => getMySignature());
}

export async function saveMySignatureAction(
  image: string,
  style: TermSignatureStyle,
): Promise<{ ok: true } | ActionFailure> {
  return run(async () => {
    await saveMySignature(image, style);
    return {};
  });
}
