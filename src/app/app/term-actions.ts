"use server";

import { revalidatePath } from "next/cache";
import { failureFrom, type ActionFailure } from "@/lib/action-result";
import { isUuid } from "@/lib/uuid";
import {
  deleteClientSignature,
  revokeClientTerm,
  signClientTerm,
  verifyClientTermIdentity,
} from "@/services/app-term.service";
import {
  saveProMySignature,
  signProTerm,
} from "@/services/app-pro-term.service";
import type {
  AppSignInput,
  AppTermDetail,
  AppVerifyInput,
  ClientTermDetail,
  ProMySignature,
} from "@/types/app-term";
import type { TermSignatureStyle } from "@/types/term-document";

const INVALID: ActionFailure = { ok: false, message: "Pedido inválido." };

/** Roda a chamada e devolve o erro da API (com `reason`) como falha da ação. */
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

// Assinar ou revogar muda a lista e o ponto de pendências do menu/início:
// revalida o app inteiro (layout) em vez de listar caminhos.
const refresh = () => revalidatePath("/app", "layout");

// App do cliente

/** Só confere CPF e nascimento: não altera o termo, então não revalida. */
export async function verifyAppTermIdentityAction(
  id: string,
  input: AppVerifyInput,
): Promise<{ ok: true } | ActionFailure> {
  if (!isUuid(id)) return INVALID;
  return run(async () => {
    await verifyClientTermIdentity(id, input);
    return {};
  });
}

export async function signAppTermAction(
  id: string,
  input: AppSignInput,
): Promise<{ ok: true; term: ClientTermDetail } | ActionFailure> {
  if (!isUuid(id)) return INVALID;
  return run(async () => ({ term: await signClientTerm(id, input) }), refresh);
}

export async function revokeAppTermAction(
  id: string,
): Promise<{ ok: true; term: ClientTermDetail } | ActionFailure> {
  if (!isUuid(id)) return INVALID;
  return run(async () => ({ term: await revokeClientTerm(id) }), refresh);
}

/** Apaga a assinatura guardada; as telas de termos deixam de oferecê-la. */
export async function deleteAppSignatureAction(): Promise<
  { ok: true } | ActionFailure
> {
  return run(async () => {
    await deleteClientSignature();
    return {};
  }, refresh);
}

// App do profissional

export async function signProTermAction(
  id: string,
): Promise<{ ok: true; term: AppTermDetail } | ActionFailure> {
  if (!isUuid(id)) return INVALID;
  return run(async () => ({ term: await signProTerm(id) }), refresh);
}

export async function saveProSignatureAction(input: {
  image: string;
  style: TermSignatureStyle;
}): Promise<({ ok: true } & ProMySignature) | ActionFailure> {
  return run(() => saveProMySignature(input.image, input.style));
}
